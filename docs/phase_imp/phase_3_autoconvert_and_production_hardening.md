# Phase 3: Blender Headless `.fbx`/`.obj` Auto-Convert Worker & Production Hardening — "CANTHO GREEN EXPO 2027"

> [!NOTE]
> This phase adds the optional **Blender 4.2 LTS Headless Auto-Convert Worker** so admins can import `.fbx`, `.obj`, or `.zip` (`.obj + .mtl + textures`) files when partners cannot supply ready-made `.glb`/`.usdz`, followed by **Production Deployment & Security Hardening** (standalone Next.js `Dockerfile`, Docker Compose, Caddy SSL, `Permissions-Policy`, `/api/health`, optional subdomain isolation in `src/proxy.ts`, and automated PostgreSQL backups).

---

## 1. Objectives & Scope

1. **Blender 4.2 LTS Headless Auto-Convert Worker (`worker/`):**
   - Dedicated Docker container running **Blender 4.2 LTS Headless** (`blender --background --python convert_3d.py`) to convert `.fbx` and `.obj` (including `.zip` bundles with `.mtl` + textures) into web-ready `.glb` and iOS-ready `.usdz`.
   - Strict sequential execution (**1 job at a time**, **60-second timeout**) plus **stuck-job crash recovery** (any `PROCESSING` job older than 3 minutes is automatically marked `FAILED` on worker startup/poll so the queue never deadlocks).
   - Optional **auto-center X/Y and ground-to-floor (`minZ = 0`)** alignment in `convert_3d.py` so converted models sit cleanly on real-world surfaces in AR (`ar-placement="floor"`).
   - Outputs are saved to `DRAFT` with a mandatory Admin visual verification banner in `<model-viewer>` before publishing.
2. **Admin Conversion API & UI Integration:**
   - Extend `/api/admin/upload/presign` to accept `.fbx`, `.obj`, and `.zip` into the `raw/` prefix.
   - Add `POST /api/admin/convert` (enqueue `ConversionJob`) and `GET /api/admin/convert/[jobId]` (poll job status & diagnostics).
   - Add an **"Import `.fbx` / `.obj` (Auto-Convert)"** section inside Tab 2 of `ProductEditorForm.tsx` with live status polling (`QUEUED` → `PROCESSING` → `DONE` / `FAILED`).
3. **Production Deployment & Hardening:**
   - Root multi-stage `Dockerfile` for Next.js (`output: "standalone"` in `next.config.ts`) to keep the production image lightweight (~180 MB).
   - Production `deploy/docker-compose.prod.yml` orchestrating `web` (Next.js), `postgres` (PostgreSQL 16), `worker` (Blender 4.2 LTS Headless), and `caddy` (automatic TLS/HTTPS reverse proxy), sharing `./public/uploads:/app/public/uploads` when `STORAGE_DRIVER="local"`.
   - Lightweight `GET /api/health` endpoint verifying app + PostgreSQL connectivity for Docker healthchecks.
   - Proper HTTP security & AR headers (`Permissions-Policy: camera=(self), microphone=(self), xr-spatial-tracking=(self), gyroscope=(self), accelerometer=(self)`).
   - Optional subdomain isolation (`admin.canthoexpo.vn` vs `canthoexpo.vn`) inside Next.js 16 **`src/proxy.ts`**.
   - Automated daily PostgreSQL backups (`pg_dump` uploaded to Cloudflare R2 private prefix `backups/`).

---

## 2. `.fbx` / `.obj` Auto-Convert Architecture

```mermaid
flowchart LR
    Admin["Admin (/admin/products/[id])"]
    Presign["POST /api/admin/upload/presign (raw/)"]
    ConvertAPI["POST /api/admin/convert & GET /api/admin/convert/[jobId]"]
    Storage["Cloudflare R2 / Shared Local Volume"]
    DB["PostgreSQL (ConversionJob Table)"]
    Worker["Docker Blender 4.2 LTS Worker (Sequential 1-by-1)"]

    Admin -->|"1. Upload .fbx / .obj / .zip"| Presign
    Presign -->|"Direct PUT"| Storage
    Admin -->|"2. Enqueue ConversionJob"| ConvertAPI
    ConvertAPI -->|"3. Insert QUEUED job"| DB
    Worker -->|"4. Poll next QUEUED job + recover stuck jobs"| DB
    Worker -->|"5. Download raw file"| Storage
    Worker -->|"6. blender --background convert_3d.py"| Worker
    Worker -->|"7. Upload .glb + .usdz"| Storage
    Worker -->|"8. Save URLs + glbMeta + status=DONE"| DB
    Admin -->|"9. Poll status & inspect in <model-viewer>"| ConvertAPI
```

### Database Addition (`ConversionJob` Model)

| Column | Type | Description |
| :--- | :--- | :--- |
| `id` | `string (PK)` | Unique job ID |
| `productId` | `string (FK)` | Target `Product` record |
| `sourceKey` | `string` | Storage key of uploaded raw `.fbx` / `.obj` / `.zip` |
| `sourceExt` | `string` | `fbx` \| `obj` \| `zip` |
| `autoGround` | `boolean` | Center X/Y and align lowest vertex to `Z = 0` for AR floor placement (default `true`) |
| `status` | `enum` | `QUEUED` \| `PROCESSING` \| `DONE` \| `FAILED` |
| `outputGlbUrl` | `string?` | Generated `.glb` public URL |
| `outputUsdzUrl` | `string?` | Generated `.usdz` public URL |
| `diagnosticsJson` | `jsonb?` | Extracted `triangles`, `dimensions` (m), `hasTextures`, `warnings[]` |
| `errorLog` | `text?` | Truncated stderr if conversion failed or timed out |
| `startedAt` | `datetime?` | Timestamp when worker picked up the job (used for stuck-job recovery) |
| `createdAt` / `finishedAt` | `datetime` | Timestamps for SLA monitoring |

### Phase 3 API Contract

| Method & Route | Purpose |
| :--- | :--- |
| `POST /api/admin/convert` | Validate `productId` & `sourceKey`, insert `ConversionJob` (`QUEUED`), return `jobId` |
| `GET /api/admin/convert/[jobId]` | Poll conversion progress (`QUEUED` / `PROCESSING` / `DONE` / `FAILED`), output URLs, and diagnostics |
| `GET /api/health` | Public lightweight healthcheck (`200 OK` with `{ ok: true, db: "connected" }`, or `503` if DB unreachable) |

### Blender Conversion Script Responsibilities (`worker/scripts/convert_3d.py`)
1. Clear default Blender scene (`Cube`, `Camera`, `Light`).
2. Import input file based on extension:
   - `.fbx` -> `bpy.ops.import_scene.fbx(filepath=...)`
   - `.obj` -> `bpy.ops.wm.obj_import(filepath=...)` (if `.zip`, extract safely with Zip-Slip protection to a temp dir first and locate `.obj` + `.mtl` + textures).
3. If `--auto-ground` is enabled, compute combined world-space bounding box of all mesh objects, translate X/Y center to origin `(0, 0)`, and shift Z so `minZ = 0` (preventing floating AR models).
4. Compute final bounding box (`W × H × D` in meters), total triangle count, and whether any mesh material lacks image textures (`hasTextures`).
5. Export `.glb` via `bpy.ops.export_scene.gltf(filepath=..., export_format='GLB', export_materials='EXPORT')`.
6. Export `.usdz` via `bpy.ops.wm.usd_export(filepath=..., export_materials=True, export_textures=True)`.
7. Print a single structured JSON summary line to stdout for the Node.js worker to parse and persist.

### Admin UX Safeguards for Converted Models
- **Never auto-publish:** Completed jobs attach `outputGlbUrl` and `outputUsdzUrl` to the product draft and display an amber warning banner:
  - *"Converted automatically from `.fbx`/`.obj`. Please inspect materials, textures, and real-world AR dimensions in the 3D preview below before publishing."*
- **Known Limitations Surfaced to Admin:** Non-PBR materials (3ds Max V-Ray / Corona) or `.obj` files uploaded without `.mtl`/textures will trigger a `"Missing textures detected"` warning so the admin can request a native `.glb` export from the 3D artist.

---

## 3. Production Hardening & Deployment Topology

### Docker Compose Production Stack (`deploy/docker-compose.prod.yml`)
- **`web`**: Multi-stage Next.js standalone container (`Dockerfile`, `output: "standalone"`), `NODE_ENV=production`, healthcheck via `GET /api/health`, mounts shared `./public/uploads:/app/public/uploads` when `STORAGE_DRIVER="local"`.
- **`postgres`**: `postgres:16-alpine` with persistent named volume `pg_data` and `unaccent` / `pg_trgm` extensions enabled.
- **`worker`**: Node 22 + **Blender 4.2 LTS Headless** container (`mem_limit: 2560m`) polling `ConversionJob` sequentially with 60s per-job timeout and 3-minute stuck-job recovery; mounts shared `./public/uploads:/app/public/uploads` when `STORAGE_DRIVER="local"`.
- **`caddy`**: Automatic Let's Encrypt HTTPS for `canthoexpo.vn` (and optional `admin.canthoexpo.vn`), HTTP/3 enabled, forwarding to `web:3000`.

### Security & AR Headers Checklist
- **HTTPS Enforced:** Required by iOS Safari and Android Chrome for WebXR, AR Quick Look, Camera, and 360° Gyroscope sensors.
- **Permissions-Policy:**
  ```text
  Permissions-Policy: camera=(self), microphone=(self), xr-spatial-tracking=(self), gyroscope=(self), accelerometer=(self)
  ```
- **Optional Admin Subdomain Isolation (`src/proxy.ts`):**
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
Dockerfile                             # Multi-stage Next.js standalone production image
src/app/api/
├── health/route.ts                    # Lightweight app + PostgreSQL healthcheck
└── admin/convert/
    ├── route.ts                       # POST enqueue ConversionJob
    └── [jobId]/route.ts               # GET poll ConversionJob status
worker/
├── Dockerfile                         # Node 22 + Blender 4.2 LTS Headless
├── index.ts                           # Sequential PostgreSQL job poller + stuck-job recovery + R2/Local upload
└── scripts/
    └── convert_3d.py                  # Blender Python script (.fbx/.obj -> .glb + .usdz + auto-ground + metadata)
deploy/
├── docker-compose.prod.yml            # web + postgres + worker + caddy (+ shared uploads volume)
├── Caddyfile                          # Auto-HTTPS + HTTP/3 + security headers
└── backup-db.sh                       # Nightly pg_dump to Cloudflare R2
```

---

## 5. Acceptance Criteria & Production Readiness Checklist

- [ ] Uploading a `.fbx` or `.obj` (`.zip`) in `/admin/products/[id]` enqueues a `ConversionJob`, converts sequentially via Blender 4.2 LTS Headless, auto-grounds for AR, and renders the resulting `.glb` in `<model-viewer>` with warnings if textures are missing.
- [ ] Concurrent uploads queue cleanly without exceeding the worker's 2.5 GB RAM limit; malformed files fail gracefully within 60 seconds; worker restarts recover any stuck `PROCESSING` jobs automatically.
- [ ] Multi-stage Next.js standalone `Dockerfile` builds cleanly and passes `GET /api/health`.
- [ ] Production site runs over HTTPS with valid TLS, AR launches cleanly on both Android Chrome (Scene Viewer) and iOS Safari (AR Quick Look), and 360° gyroscope works on mobile.
- [ ] Optional `ADMIN_HOSTNAME` rule in `src/proxy.ts` isolates `/admin` from the public domain when enabled.
- [ ] Nightly `pg_dump` backup uploads cleanly to R2 and restores successfully on a clean test database.
