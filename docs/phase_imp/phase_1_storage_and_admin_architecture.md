# Phase 1: Storage Architecture & Admin CRUD Plan — "CANTHO GREEN EXPO 2027"

> [!NOTE]
> This document defines the finalized technical architecture and phased implementation plan to upgrade the **"CANTHO GREEN EXPO 2027"** static showcase into a full-stack system with **PostgreSQL**, **Cloudflare R2** object storage (with local disk fallback), a **single-admin CMS (`/admin`)**, **3D Health Check validation**, **Hybrid 360° Tour hosting**, and an optional **Blender Headless `.fbx`/`.obj` auto-convert worker**.

---

## 1. Finalized Architecture Decisions (Decision Log)

| Area | Finalized Choice | Key Rationale |
| :--- | :--- | :--- |
| **Deployment & Storage** | **Option A — Hybrid Cloud**: Next.js + Node.js Worker (Docker VPS) + **PostgreSQL** + **Cloudflare R2** | Zero egress fees (`$0/GB`), 10 GB free storage, global Cloudflare CDN, direct Presigned URL uploads (no 4.5 MB serverless limit), and standard S3 API (`@aws-sdk/client-s3`) for zero vendor lock-in. Includes automatic **Local Disk (`public/uploads/`)** fallback for local development. |
| **Database** | **PostgreSQL 16 + Prisma ORM** | Native `JSONB` for semi-structured 3D metadata (`glbMeta`, `traceability`, `hotspots`, `storyBlocks`), `unaccent` + `pg_trgm` for accent-insensitive Vietnamese search, ACID transactions for `MediaAsset` orphan cleanup, and seamless deployment on Docker VPS or Neon. |
| **Repository Structure** | **Single Unified Next.js Repo (`greenvn`)** with clean Public/Admin route separation | Shares Prisma schema, TypeScript types, and `<model-viewer>` components directly. Next.js App Router automatically code-splits `/admin/*` so public visitors load 0 KB of admin code. Heavy jobs (360° ZIP extraction, Blender conversion) run in a separate Docker worker container. |
| **Admin Access & UX** | **Hidden Direct Route (`/admin`) + Logged-in Quick-Edit Pill** | Keeps the public UI 100% clean (no "Admin" or "Login" buttons on public header/footer). Admin accesses `/admin` directly (or optional subdomain `admin.canthoexpo.vn` via middleware). A subtle quick-edit pill appears on public pages *only* when an authenticated admin session cookie is active. |
| **Authentication** | **Single Admin Account** (No multi-role RBAC in Phase 1) | Configured via `ADMIN_EMAIL` and `ADMIN_PASSWORD_HASH` (seeded into DB / `.env`). Uses signed **HttpOnly JWT cookies (`jose`)** enforced across `/admin/*` and `/api/admin/*` by Next.js Middleware. |
| **3D Asset Policy** | **Preserve Original `.glb` / `.usdz` + Mandatory "3D Health Check" Warnings** | Avoids automatic re-compression that could alter PBR materials, lighting, or animations. Instead, inspects files client-side before upload and surfaces clear Green/Yellow/Red warnings plus live `<model-viewer>` preview. |
| **`.fbx` / `.obj` Support** | **Optional Auto-Convert Worker (Blender Headless in Docker)** | Browsers (`<model-viewer>`) and native AR (Android Scene Viewer / iOS Quick Look) require `.glb` + `.usdz`. A sequential Blender Headless worker converts `.fbx`/`.obj` (or `.zip` with `.obj + .mtl + textures`) into `.glb` + `.usdz`, requiring manual admin preview before publishing. |
| **Tour 360° Hosting** | **Hybrid Dual-Mode** (Upload `.zip` to R2 **OR** Paste External URL) | Supports full ownership by uploading Pano2VR/krpano/3DVista `.zip` packages extracted safely onto R2 (`tours/<slug>/v<ts>/`), while also allowing instant URL pasting (e.g., `vtour.cloud`) for rapid demos. |

---

## 2. Asset Characteristics & Storage Economics

Unlike standard content websites, **"CANTHO GREEN EXPO 2027"** serves heavy interactive media:

| Asset Type | Format | Typical Size | Technical Requirements |
| :--- | :--- | :--- | :--- |
| **3D Model (Web + Android AR)** | `.glb` (glTF 2.0 binary) | 5 – 50 MB *(up to 100 MB raw)* | `Content-Type: model/gltf-binary`, CORS enabled, optional separate Desktop/Mobile `.glb` slots |
| **iOS AR Model (Quick Look)** | `.usdz` | 5 – 30 MB | `Content-Type: model/vnd.usdz+zip`, direct download for iOS Safari |
| **360° Virtual Tour** | HTML5 `.zip` package (`index.html`, `pano.xml`, `tiles/.../*.jpg`, `.mp3`) | 30 – 300 MB *(hundreds–thousands of small tile files)* | Must be extracted preserving directory hierarchy and served as static files for `<iframe>` embedding |
| **Posters & Edge TTS Audio** | `.webp`, `.jpg`, `.mp3` | 100 KB – 2 MB | `.mp3` must support HTTP `206 Partial Content` byte-range requests |

### Why Cloudflare R2 Wins Over Alternatives

| Criterion | **Cloudflare R2** *(Selected)* | **AWS S3 + CloudFront** | **Supabase Storage** | **Single VPS Local Disk** |
| :--- | :--- | :--- | :--- | :--- |
| **Free Tier** | **10 GB** storage, **unlimited `$0` egress**, 1M writes / 10M reads per month | 5 GB / 100 GB egress (first 12 months only) | 1 GB storage, 5 GB egress *(auto-pauses after 7 days idle)* | Limited by VPS NVMe disk |
| **Paid Storage / Egress** | **`$0.015`/GB** storage · **`$0`/GB egress** | `$0.023`/GB storage · **`$0.09`/GB egress** (~`$90`/TB) | `$25`/mo base (100 GB storage, 250 GB egress) | Fixed VPS cost (~250k–450k VND/mo) |
| **Portability** | S3-compatible (`@aws-sdk/client-s3`) — switch to MinIO/S3 via `.env` | Native S3 | Supabase SDK / RLS coupled | Manual migration required |

### Standardized Storage Object Key Layout

All objects use content-hashed or versioned keys with `Cache-Control: public, max-age=31536000, immutable`:

```text
bucket-cantho-expo/
├── models/
│   └── <product-slug>/
│       ├── desktop-<hash>.glb        # Original desktop .glb
│       ├── mobile-<hash>.glb         # Optional lighter mobile .glb
│       └── ios-<hash>.usdz           # Original iOS AR Quick Look .usdz
├── tours/
│   └── <tour-slug>/
│       └── v<timestamp>/             # Versioned folder to prevent stale tile caching
│           ├── index.html
│           ├── pano.xml
│           ├── pano2vr_player.js
│           ├── skin.js
│           └── tiles/node1/...
├── images/
│   ├── products/<hash>.webp
│   └── tours/<hash>.webp
└── audio/
    └── tts/<slug>-<voice>-<textHash>.mp3   # Pre-generated Edge TTS MP3 cache
```

---

## 3. Upload, Validation & Processing Pipelines

```mermaid
flowchart LR
    Admin["Admin Browser (/admin)"]
    Health["Client 3D Health Check + <model-viewer>"]
    API["Next.js API (JWT Auth + Presign)"]
    Storage["Cloudflare R2 / Local Adapter"]
    Worker["VPS Node Worker (ZIP / Blender / TTS)"]
    DB["PostgreSQL (Prisma)"]
    CDN["Public CDN (R2 Custom Domain)"]

    Admin -->|"1. Drop .glb / .usdz"| Health
    Health -->|"2. Request Presigned URL"| API
    API -->|"3. Signed PUT URL (5 min)"| Admin
    Admin -->|"4. Direct Upload with Progress Bar"| Storage
    Admin -->|"5. Save Metadata + Publish"| API
    API -->|"6. Persist Record"| DB
    Admin -->|"ZIP 360° / .fbx / .obj / TTS"| Worker
    Worker -->|"Extract ZIP / Blender Convert / Cache MP3"| Storage
    Worker -->|"Update Entry URL & Status"| DB
    Storage --> CDN
```

### 3.1. 3D Asset Policy: Keep Original + "3D Health Check"

Original `.glb` and `.usdz` files are **never silently modified**. When an admin selects a file, the browser immediately inspects the GLB binary header/JSON chunk and displays a 6-point diagnostic card alongside a live `<model-viewer>` preview:

| Check | Severity | Admin Warning Behavior |
| :--- | :--- | :--- |
| **1. File Magic Bytes** | **Red (Hard Block)** | Rejects invalid `.glb` (missing `0x676C5446` `glTF` header) or renamed `.fbx`/`.obj` files in the `.glb` slot. |
| **2. File Size** | **Green** `< 10 MB` · **Yellow** `10–25 MB` · **Red** `> 25 MB` | Warns that files `> 15 MB` may load slowly on 4G mobile networks. |
| **3. Texture Resolution** | **Yellow** `4K (4096px)` · **Red** `≥ 8K (8192px)` | Warns about high VRAM usage and potential Safari iOS tab crashes (matching the 8K issue found on the reference site). |
| **4. Triangle Count (Polycount)** | **Yellow** `> 100k` · **Red** `> 250k` | Warns about frame drops on mid-range mobile devices. |
| **5. Real-World AR Dimensions** | **Yellow** if `< 0.05m` or `> 5m` | Displays exact `W × H × D (m)` from mesh bounding boxes so admins immediately catch unit-scale mistakes (`cm` exported as `m`). |
| **6. AR Pairing & Draco Check** | **Info / Yellow** | Alerts if `.usdz` is missing (iOS AR Quick Look) or `KHR_draco_mesh_compression` is absent. |

> [!TIP]
> Admins can still click **"Upload Original Anyway"** on Yellow/Red advisory warnings — only corrupted or non-GLB/USDZ format errors are hard-blocked.

### 3.2. Optional `.fbx` / `.obj` Auto-Convert Worker (Docker + Blender Headless)

- **Scope:** Dedicated worker container running `blender --background --python scripts/convert_3d.py` to convert `.fbx`, `.obj`, or `.zip` (`.obj + .mtl + textures`) into `.glb` and `.usdz`.
- **Safety Controls:**
  - Strict **sequential queue (1 job at a time)** to cap RAM usage at 1–2 GB on a 4 GB VPS.
  - Hard **60-second timeout** per conversion job.
  - **Never auto-published:** Outputs are saved as `DRAFT` and displayed inside `<model-viewer>` with a yellow banner instructing the admin to verify materials, textures, and scale before publishing.

### 3.3. Tour 360° Hybrid Pipeline (`.zip` Upload + URL Fallback)

- **Mode 1 — `.zip` Package Upload (Production Default):**
  - Streaming extraction (`yauzl` / `unzipper`) with **3 mandatory security layers**:
    1. **Zip-Slip Protection:** Reject any entry containing `..` or absolute paths.
    2. **Extension Whitelist:** Allow only `.html`, `.xml`, `.js`, `.css`, `.json`, `.jpg`, `.jpeg`, `.png`, `.webp`, `.svg`, `.woff2`, `.mp3`, `.mp4`, `.glb`.
    3. **Entry Discovery:** Automatically locate `index.html` (even if wrapped in a single top-level folder) and batch-upload all files to `tours/<slug>/v<timestamp>/` with accurate `Content-Type` headers.
- **Mode 2 — External Embed URL:**
  - Admin pastes a ready-made tour URL (e.g., `https://vtour.cloud/...`) for immediate preview without uploading a `.zip`.

### 3.4. Edge TTS Audio Caching Pipeline

- When the admin saves `ttsScript` or clicks generate in `/admin`, the backend generates `.mp3` audio via Edge TTS (`"Hoài My (Nữ)"` / `"Nam Minh (Nam)"`) and stores it under `audio/tts/` in R2.
- Public pages stream cached `.mp3` directly from CDN with zero latency and automatic fallback to browser `speechSynthesis` if unavailable.

---

## 4. Database Schema Design (PostgreSQL + Prisma)

```mermaid
erDiagram
    ADMIN_USER ||--o{ AUDIT_LOG : records
    PRODUCT ||--o{ TOUR_SCENE_PRODUCT : linked_in
    TOUR_SCENE ||--o{ TOUR_SCENE_PRODUCT : showcases
    MEDIA_ASSET ||--o{ PRODUCT : referenced_by
    MEDIA_ASSET ||--o{ TOUR_SCENE : referenced_by

    PRODUCT {
        string id PK
        string slug UK
        string name
        string category
        string categoryLabel
        string categoryColor
        string origin
        boolean verified
        string verifiedLabel
        string summary
        text story
        string producer
        string moq
        string certification
        string traceabilityCode
        jsonb traceabilitySteps
        string posterUrl
        string glbUrl
        string glbMobileUrl
        string usdzUrl
        jsonb glbMeta
        text ttsScript
        string ttsAudioUrl
        string status
        int sortOrder
        datetime createdAt
        datetime updatedAt
    }

    TOUR_SCENE {
        string id PK
        string slug UK
        string number
        string title
        string tagline
        string location
        string zone
        string zoneColor
        string thumbnailUrl
        string tourSourceType
        string tourEntryUrl
        string tourStoragePrefix
        string description
        text intro
        text storyLead
        jsonb storyBlocks
        jsonb steps
        jsonb metrics
        text ttsScript
        string ttsAudioUrl
        string status
        int sortOrder
        datetime updatedAt
    }

    TOUR_SCENE_PRODUCT {
        string tourSceneId FK
        string productId FK
        int sortOrder
    }

    MEDIA_ASSET {
        string id PK
        string storageKey UK
        string publicUrl
        string kind
        string mimeType
        bigint sizeBytes
        string sha256
        string status
        datetime createdAt
    }

    ADMIN_USER {
        string id PK
        string email UK
        string passwordHash
        string role
        boolean isActive
        datetime lastLoginAt
    }
```

### Orphan File Cleanup Strategy

When an admin replaces a heavy `.glb` or `.zip` tour package, the old `MediaAsset` row is marked `status = 'ORPHAN'` inside the same PostgreSQL transaction rather than deleted synchronously. A scheduled cleanup endpoint/cron deletes `ORPHAN` objects older than 24 hours from R2/Local storage to prevent storage bloat safely.

---

## 5. Admin Panel UI & API Contract (`/admin`)

The Admin Panel reuses the **"CANTHO GREEN EXPO 2027"** visual palette (`#105000` forest green + `#FAF4EE` warm cream) with a clean sidebar layout isolated under `src/app/admin/`:

### Admin Routes
- **`/admin/login`**: Single-admin email/password login issuing a signed `HttpOnly` JWT cookie (`ctge_admin_session`, `role: "ADMIN"`, `aud: "admin"`).
- **`/admin`**: Overview dashboard (published/draft counts for 3D Products & 360° Tours, total storage footprint, recent updates, quick actions).
- **`/admin/products` & `/admin/products/[id]`**:
  - Searchable/filterable table with completeness badges (`GLB`, `USDZ`, `TTS`, `3D Warnings`).
  - 4-tab editor form:
    1. **General & Story** (name, slug, category, origin, OCOP badge, summary, story).
    2. **3D & AR Assets** (drag-and-drop `.glb` / `.glbMobile` / `.usdz`, **3D Health Check** panel, upload progress bar, live `<model-viewer>` preview).
    3. **Traceability & B2B** (producer, certification, MOQ, dynamic traceability timeline steps).
    4. **Edge TTS Narration** (Vietnamese script editor, voice preview, generate & cache `.mp3`).
- **`/admin/tours` & `/admin/tours/[id]`**:
  - Hybrid 360° source toggle (**Upload `.zip`** vs **Paste URL**) with live `<iframe>` preview.
  - Hotspot steps editor (`01`, `02`, `03` with `#node` hash), story blocks, metrics, and linked 3D products selector.
- **`/admin/media`**: Asset library with file sizes, usage status (`ACTIVE` / `ORPHAN`), and one-click orphan cleanup.

### Admin & Public API Routes
- `POST /api/admin/auth/login` · `POST /api/admin/auth/logout` · `GET /api/admin/auth/me`
- `POST /api/admin/upload/presign` (returns R2 Presigned PUT URL or local upload token)
- `PUT /api/admin/upload/local` (local-dev fallback endpoint when R2 credentials are not set)
- `GET/POST /api/admin/products` · `GET/PATCH/DELETE /api/admin/products/[id]`
- `GET/POST /api/admin/tours` · `GET/PATCH/DELETE /api/admin/tours/[id]` · `POST /api/admin/tours/[id]/upload-zip`
- `GET/DELETE /api/admin/media` · `POST /api/admin/media/cleanup`
- `POST /api/admin/tts/generate` (generates and caches Edge TTS `.mp3` to storage)

### Security & Future-Proofing Safeguards (Enforced from Phase 1)
1. **Defense-in-Depth Auth:** Next.js 16 **`src/proxy.ts`** (replacing legacy `middleware.ts`) guards `/admin/*` and `/api/admin/*` at the edge, **and** every `/api/admin/*` route handler explicitly invokes `requireAdmin()` before mutating data.
2. **Scoped Admin Session & Login Rate Limiting:** Cookie `ctge_admin_session` uses `HttpOnly; Secure; SameSite=Lax` with explicit JWT claims (`role: "ADMIN"`, `aud: "admin"`) so any future public user auth (`User` table + separate cookie) can never collide with admin privileges. `POST /api/admin/auth/login` enforces rate limiting (`5` failed attempts per `15` minutes).
3. **Cross-Origin Storage Isolation (Anti-XSS for 360° Tours):** In production, serve all R2 assets (especially extracted 360° `.html`/`.js` packages) from a separate origin (`cdn.canthoexpo.vn` or `*.r2.dev`) so third-party tour scripts never share origin with `/admin`.
4. **Immediate Cache Revalidation:** All Admin product/tour mutations invoke Next.js `revalidatePath("/")`, `revalidatePath("/san-pham/[slug]")`, and `revalidatePath("/trai-nghiem-360/[id]")` so public pages reflect updates instantly without rebuilding or restarting.

---

## 6. Phased Implementation Roadmap

### Phase 1 — Core Foundation: PostgreSQL + Storage Adapter + Auth + Product 3D CRUD *(Immediate Next Step)*
1. Add `docker-compose.yml` (`postgres:16-alpine`) and `.env.example` (`DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`, `STORAGE_DRIVER=local|r2`, `R2_*` vars).
2. Configure **Prisma + PostgreSQL** (`prisma/schema.prisma`, including `AdminUser.role` & `isActive` for future multi-admin growth) and create `prisma/seed.ts` migrating all 4 current demo products and 4 360° scenes from `src/data/products.ts` and `src/data/site.ts` into PostgreSQL.
3. Build the unified **Storage Adapter** (`src/lib/storage/`) supporting both **Cloudflare R2 (`@aws-sdk/client-s3`)** and **Local Disk (`public/uploads/`)** transparently via `STORAGE_DRIVER`.
4. Implement **Single-Admin Auth** (`src/lib/auth.ts` with `jose` + `bcryptjs`, login rate limiting, `/admin/login`, `src/proxy.ts` protecting `/admin/*` & `/api/admin/*`, and `requireAdmin()` in API handlers) plus the logged-in-only **Quick-Edit Pill** on public pages.
5. Refactor public pages (`/`, `/san-pham/[slug]`, `/trai-nghiem-360/[id]`) to read live data from PostgreSQL (with graceful static fallback if DB is unavailable) and wire `revalidatePath` on every Admin write.
6. Build `/admin` Dashboard and `/admin/products` full **CRUD + Presigned Upload + Client-Side 3D Health Check + Live `<model-viewer>` Preview**.

#### Phase 1 Acceptance Criteria & Verification Checklist
- [ ] `docker compose up -d postgres`, `npx prisma migrate dev`, and `npx prisma db seed` run cleanly and populate all 4 demo products, 4 tour scenes, and 1 seeded `AdminUser`.
- [ ] Unauthenticated requests to `/admin` redirect to `/admin/login`; unauthenticated requests to `/api/admin/*` return `401 Unauthorized`; repeated invalid logins trigger `429 Too Many Requests`.
- [ ] Public pages (`/`, `/san-pham/[slug]`) show **zero** "Admin" or "Login" buttons for anonymous visitors, and show the floating Quick-Edit Pill only when logged in as Admin.
- [ ] Admin can create, edit, reorder, publish/draft, and delete 3D products; changes appear immediately on `/` and `/san-pham/[slug]` via `revalidatePath`.
- [ ] Dropping a `.glb` / `.usdz` in `/admin/products/[id]` runs the 6-point **3D Health Check** (hard-blocking invalid magic bytes, warning on size/4K-8K textures/polycount/AR scale/missing `.usdz`), previews live in `<model-viewer>`, and uploads cleanly via `StorageAdapter` (Local Disk in dev, Cloudflare R2 when configured).
- [ ] `npm run build` succeeds with zero TypeScript or Next.js 16 errors.

### Phase 2 — Tour 360° Hybrid CRUD + Edge TTS Caching + Media Manager
- Detailed specification: [phase_2_tour360_tts_media_admin.md](./phase_2_tour360_tts_media_admin.md)
1. Build `/admin/tours` CRUD supporting both **External URL** and **`.zip` Package Upload** (streaming extraction with Zip-Slip protection + batch upload to R2/Local).
2. Add **Edge TTS Pre-Generation & Storage Caching** button in product and tour editors.
3. Build `/admin/media` library and `ORPHAN` asset cleanup job.

### Phase 3 — Optional `.fbx` / `.obj` Auto-Convert Worker & Production Hardening
- Detailed specification: [phase_3_autoconvert_and_production_hardening.md](./phase_3_autoconvert_and_production_hardening.md)
1. Add `worker/` Docker service with **Blender Headless** (`convert_3d.py`) and sequential job queue to convert `.fbx` / `.obj` (`.zip`) into `.glb` + `.usdz`.
2. Add optional subdomain routing (`admin.canthoexpo.vn`) in Next.js Middleware and production Caddy reverse-proxy config with SSL & `Permissions-Policy` headers.
