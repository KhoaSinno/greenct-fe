# Phase 3: Blender Headless `.fbx`/`.obj` Auto-Convert Worker & Production Hardening — "CANTHO GREEN EXPO 2027"

> [!NOTE]
> This phase adds the optional **Blender Headless Auto-Convert Worker** so admins can import `.fbx`, `.obj`, or `.zip` (`.obj + .mtl + textures`) files when partners cannot supply ready-made `.glb`/`.usdz`, followed by **Production Deployment & Security Hardening** (Docker Compose, Caddy SSL, `Permissions-Policy`, optional subdomain isolation, and automated PostgreSQL backups).

---

## 1. Objectives & Scope

1. **Blender Headless Auto-Convert Worker (`worker/`):**
   - Dedicated Docker container running **Blender Headless** (`blender --background --python convert_3d.py`) to convert `.fbx` and `.obj` (including `.zip` bundles with `.mtl` + textures) into web-ready `.glb` and iOS-ready `.usdz`.
   - Strict sequential execution (**1 job at a time**, **60-second timeout**) to protect VPS memory stability.
   - Outputs are saved to `DRAFT` with a mandatory Admin visual verification banner in `<model-viewer>` before publishing.
2. **Production Deployment & Hardening:**
   - Production `docker-compose.prod.yml` orchestrating `web` (Next.js), `postgres` (PostgreSQL 16), `worker` (Blender Headless), and `caddy` (automatic TLS/HTTPS reverse proxy).
   - Proper HTTP security & AR headers (`Permissions-Policy: camera=(self), xr-spatial-tracking=(self), gyroscope=(self), accelerometer=(self)`).
   - Optional subdomain isolation (`admin.canthoexpo.vn` vs `canthoexpo.vn`) via Next.js Middleware.
   - Automated daily PostgreSQL backups (`pg_dump` uploaded to Cloudflare R2 private prefix `backups/`).

---

## 2. `.fbx` / `.obj` Auto-Convert Architecture

```mermaid
flowchart LR
    Admin["Admin (/admin/products/[id])"]
    API["Next.js API (Create ConversionJob)"]
    Storage["Cloudflare R2 (raw/ & models/)"]
    DB["PostgreSQL (ConversionJob Table)"]
    Worker["Docker Blender Worker (Sequential 1-by-1)"]

    Admin -->|"1. Upload .fbx / .obj / .zip"| Storage
    Admin -->|"2. Trigger Convert Job"| API
    API -->|"3. Insert QUEUED job"| DB
    Worker -->|"4. Poll next QUEUED job"| DB
    Worker -->|"5. Download raw file"| Storage
    Worker -->|"6. blender --background convert_3d.py"| Worker
    Worker -->|"7. Upload .glb + .usdz"| Storage
    Worker -->|"8. Save URLs + glbMeta + status=DONE"| DB
    Admin -->|"9. Poll status & inspect in <model-viewer>"| API
```

### Database Addition (`ConversionJob` Model)

| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `string (PK)` | Unique job ID |
| `productId` | `string (FK)` | Target `Product` record |
| `sourceKey` | `string` | Storage key of uploaded raw `.fbx` / `.obj` / `.zip` |
| `sourceExt` | `string` | `fbx` \| `obj` \| `zip` |
| `status` | `enum` | `QUEUED` \| `PROCESSING` \| `DONE` \| `FAILED` |
| `outputGlbUrl` | `string?` | Generated `.glb` public URL |
| `outputUsdzUrl` | `string?` | Generated `.usdz` public URL |
| `diagnosticsJson` | `jsonb?` | Extracted `triangles`, `dimensions` (m), `hasTextures`, `warnings[]` |
| `errorLog` | `text?` | Truncated stderr if conversion failed or timed out |
| `createdAt` / `finishedAt` | `datetime` | Timestamps for SLA monitoring |

### Blender Conversion Script Responsibilities (`worker/scripts/convert_3d.py`)
1. Clear default Blender scene (`Cube`, `Camera`, `Light`).
2. Import input file based on extension:
   - `.fbx` -> `bpy.ops.import_scene.fbx(filepath=...)`
   - `.obj` -> `bpy.ops.wm.obj_import(filepath=...)` (if `.zip`, extract safely to temp dir first and locate `.obj` + `.mtl` + textures)
3. Compute scene-wide bounding box (`W × H × D` in meters) and total triangle count, and check if any mesh material lacks image textures (`hasTextures`).
4. Export `.glb` via `bpy.ops.export_scene.gltf(filepath=..., export_format='GLB', export_materials='EXPORT')`.
5. Export `.usdz` via `bpy.ops.wm.usd_export(filepath=..., export_materials=True, export_textures=True)`.
6. Print a structured JSON summary line to stdout for the Node.js worker to parse and persist.

### Admin UX Safeguards for Converted Models
- **Never auto-publish:** Completed jobs attach `outputGlbUrl` and `outputUsdzUrl` to the product draft and display an amber warning banner:
  - *"Converted automatically from `.fbx`/`.obj`. Please inspect materials, textures, and real-world AR dimensions in the 3D preview below before publishing."*
- **Known Limitations Surfaced to Admin:** Non-PBR materials (3ds Max V-Ray / Corona) or `.obj` files uploaded without `.mtl`/textures will trigger a `"Missing textures detected"` warning so the admin can ask the 3D artist for a native `.glb` export.

---

## 3. Production Hardening & Deployment Topology

### Docker Compose Production Stack (`docker-compose.prod.yml`)
- **`web`**: Next.js production build (`next start`), `NODE_ENV=production`, connects to `postgres` and `R2`.
- **`postgres`**: `postgres:16-alpine` with persistent named volume `pg_data` and `unaccent` / `pg_trgm` extensions enabled.
- **`worker`**: Lightweight Node.js + `blender` headless container (`mem_limit: 2560m`) polling `ConversionJob` sequentially.
- **`caddy`**: Automatic Let's Encrypt HTTPS for `canthoexpo.vn` (and optional `admin.canthoexpo.vn`), HTTP/3 enabled, forwarding to `web:3000`.

### Security & AR Headers Checklist
- **HTTPS Enforced:** Required by iOS Safari and Android Chrome for WebXR, AR Quick Look, Camera, and 360° Gyroscope sensors.
- **Permissions-Policy:**
  ```text
  Permissions-Policy: camera=(self), microphone=(self), xr-spatial-tracking=(self), gyroscope=(self), accelerometer=(self)
  ```
- **Optional Admin Subdomain Isolation (Middleware):**
  - When `ADMIN_HOSTNAME=admin.canthoexpo.vn` is set in `.env`:
    - Requests to `canthoexpo.vn/admin*` return `404`.
    - Requests to `admin.canthoexpo.vn` rewrite cleanly to `/admin/*`.
- **Cloudflare R2 Bucket CORS Policy:**
  - Allow `GET`, `HEAD`, `PUT` from `https://canthoexpo.vn` and `https://admin.canthoexpo.vn` with `Access-Control-Expose-Headers: ETag, Content-Length, Content-Range`.
- **Automated Database Backups:**
  - Nightly cron runs `pg_dump | gzip` and uploads to a private R2 prefix (`backups/db-YYYY-MM-DD.sql.gz`) with 30-day retention.

---

## 4. Planned File Structure Additions

```text
worker/
├── Dockerfile                         # Node 22 + Blender Headless
├── index.ts                           # Sequential PostgreSQL job poller + R2 upload
└── scripts/
    └── convert_3d.py                  # Blender Python script (.fbx/.obj -> .glb + .usdz + metadata)
deploy/
├── docker-compose.prod.yml            # web + postgres + worker + caddy
├── Caddyfile                          # Auto-HTTPS + HTTP/3 + security headers
└── backup-db.sh                       # Nightly pg_dump to Cloudflare R2
```

---

## 5. Acceptance Criteria & Production Readiness Checklist

- [ ] Uploading a `.fbx` or `.obj` (`.zip`) in `/admin/products/[id]` enqueues a `ConversionJob`, converts sequentially via Blender Headless, and renders the resulting `.glb` in `<model-viewer>` with warnings if textures are missing.
- [ ] Concurrent uploads queue cleanly without exceeding the worker's 2.5 GB RAM limit; malformed files fail gracefully within 60 seconds without crashing `web`.
- [ ] Production site runs over HTTPS with valid TLS, AR launches cleanly on both Android Chrome (Scene Viewer) and iOS Safari (AR Quick Look), and 360° gyroscope works on mobile.
- [ ] Optional `ADMIN_HOSTNAME` middleware isolates `/admin` from the public domain when enabled.
- [ ] Nightly `pg_dump` backup uploads cleanly to R2 and restores successfully on a clean test database.
