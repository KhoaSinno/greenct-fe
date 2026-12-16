# Phase 2: Tour 360° Hybrid CRUD, Edge TTS Caching & Media Manager — "CANTHO GREEN EXPO 2027"

> [!NOTE]
> This phase builds on top of **Phase 1** (`PostgreSQL + Prisma`, unified `StorageAdapter` for Cloudflare R2 / Local Disk, single-admin JWT auth, and Product 3D CRUD). It delivers full Admin CRUD for **360° Virtual Tours** (supporting both `.zip` uploads and external URLs), **Edge TTS audio pre-generation/caching**, and the **Media Asset Manager** with orphan cleanup.

---

## 1. Objectives & Scope

1. **Tour 360° Hybrid CRUD (`/admin/tours`, `/admin/tours/[id]`):**
   - Create, edit, reorder, publish/draft, and delete 360° scenes displayed in `"Trải nghiệm Cần Thơ qua Tour 360°"` and `/trai-nghiem-360/[id]`.
   - Support **two source modes** per scene:
     - **Mode A — Upload `.zip` Package (Recommended for Production):** Upload an HTML5 export (Pano2VR / krpano / 3DVista) -> stream-extract safely -> batch upload to R2 / Local Disk under `tours/<slug>/v<timestamp>/` -> live `<iframe>` preview.
     - **Mode B — External Embed URL (Fast Demo / Partner Hosting):** Paste an existing tour URL (e.g., `https://vtour.cloud/...`) with instant preview.
   - Manage scene metadata: hotspot steps (`01`, `02`, `03` with `#node` hash), expandable story blocks, green metrics, and linked 3D products (`TourSceneProduct`).
   - Refactor public `/` (`Tour360Section`) and `/trai-nghiem-360/[id]` (`Tour360DetailView`) to read live data from PostgreSQL via `getPublishedTourScenes()` / `getPublishedTourSceneById()`, add the logged-in `AdminQuickEditBar` on `/trai-nghiem-360/[id]`, and trigger `revalidatePath` on every Tour CRUD mutation.
   - Enable the `"Tour 360°"` (`/admin/tours`) and `"Thư viện Media"` (`/admin/media`) navigation items in `AdminShell.tsx`.
2. **Edge TTS Pre-Generation, Caching & Studio `.mp3` Fallback:**
   - Generate `.mp3` narration files (`"Hoài My (Nữ)"`, `"Nam Minh (Nam)"`) on demand from the Admin editor and cache them in Storage (`audio/tts/<slug>-<voice>-<textHash>.mp3`).
   - Also allow Admin to **upload a custom `.mp3` voiceover** directly into `ttsAudioUrl` (reusing `/api/admin/upload/presign`) as a resilient fallback if Edge TTS upstream WebSockets are ever rate-limited or studio narration is preferred.
   - Public pages play cached CDN `.mp3` files with zero latency, falling back to `/api/tts` or browser `speechSynthesis` only if no cached file exists.
3. **Media Library, R2 Registration & Prefix-Aware Orphan Cleanup (`/admin/media`):**
   - Add `POST /api/admin/media/register` so direct-to-R2 presigned uploads record `MediaAsset` metadata identically to Local Disk uploads.
   - Extend `StorageAdapter` with **`deletePrefix(prefix: string)`** (`ListObjectsV2Command` + batched `DeleteObjectsCommand` on R2; recursive `fs.rm` on Local Disk) so purging an `ORPHAN` `TOUR_ZIP` removes all extracted tile files cleanly.
   - View all uploaded assets (`GLB_DESKTOP`, `GLB_MOBILE`, `USDZ`, `IMAGE`, `TOUR_ZIP`, `TTS_AUDIO`), filter by kind/status (`ACTIVE` vs `ORPHAN`), inspect total storage usage, and purge `ORPHAN` files older than 24 hours from R2 / Local Disk.

---

## 2. Tour 360° `.zip` Upload & Safe Extraction Pipeline

```mermaid
flowchart LR
    Admin["Admin (/admin/tours/[id])"]
    API["POST /api/admin/tours/[id]/upload-zip"]
    Validate["Zip-Slip & Whitelist Validator"]
    Extract["Streaming Extractor (yauzl / unzipper)"]
    Storage["StorageAdapter (R2 Batch / Local Disk)"]
    DB["PostgreSQL (TourScene + MediaAsset)"]

    Admin -->|"Upload .zip (multipart / presigned)"| API
    API --> Extract
    Extract --> Validate
    Validate -->|"Locate index.html + map MIME types"| Storage
    Storage -->|"Upload tours/<slug>/v<ts>/..."| DB
    DB -->|"Mark previous prefix ORPHAN & return tourEntryUrl"| Admin
```

### Mandatory Security & Integrity Rules
1. **Zip-Slip Prevention:** Normalize every entry path and hard-reject any path containing `..`, leading `/`, Windows drive letters (`C:\`), or symlinks.
2. **File Extension Whitelist:** Allow only static web/tour assets:
   - `.html`, `.htm`, `.xml`, `.js`, `.mjs`, `.css`, `.json`
   - `.jpg`, `.jpeg`, `.png`, `.webp`, `.svg`, `.gif`, `.ico`
   - `.woff`, `.woff2`, `.ttf`
   - `.mp3`, `.ogg`, `.wav`, `.mp4`, `.webm`, `.glb`
   - Hard-reject `.php`, `.sh`, `.exe`, `.bat`, `.ps1`, `.env`, etc.
3. **Size & Entry Limits:** Cap maximum uncompressed size (default `500 MB`) and maximum file count (default `15,000` tile files) to prevent zip-bomb attacks.
4. **Top-Level Folder Normalization:** If the archive wraps all files inside a single root folder (e.g., `output/index.html`), strip the redundant prefix automatically so `index.html` always sits at `tours/<slug>/v<timestamp>/index.html`.
5. **Concurrent Batch Upload to R2:** Upload extracted files with bounded concurrency (e.g., `16` parallel `PutObject` calls) and exact `Content-Type` + `Cache-Control: public, max-age=31536000, immutable` headers.

---

## 3. Edge TTS Pre-Generation & Caching Flow

- **Endpoint:** `POST /api/admin/tts/generate`
- **Payload:** `{ entityType: "product" | "tour", entityId: string, text: string, voice: "vi-VN-HoaiMyNeural" | "vi-VN-NamMinhNeural" }`
- **Behavior:**
  1. Compute `textHash = sha256(voice + "::" + text).slice(0, 12)`.
  2. Check if `audio/tts/<slug>-<voice>-<textHash>.mp3` already exists in `MediaAsset` -> reuse immediately if unchanged.
  3. Otherwise synthesize via `msedge-tts`, upload the `.mp3` buffer to `StorageAdapter` with `Content-Type: audio/mpeg`, record in `MediaAsset`, mark the previous TTS audio for that entity as `ORPHAN`, and update `ttsAudioUrl` on `Product` or `TourScene`.
- **Public Player Update (`src/components/EdgeTtsPlayer.tsx`):**
  - Accept an optional `cachedAudioUrl?: string | null` prop.
  - If `cachedAudioUrl` is present for the selected voice, play directly from CDN (`new Audio(cachedAudioUrl)`) with zero server round-trip; otherwise fall back to `POST /api/tts` -> browser `speechSynthesis`.

---

## 4. API Contract (Phase 2)

| Method & Route | Purpose |
| :--- | :--- |
| `GET /api/admin/tours` | List all 360° tour scenes (draft + published) ordered by `sortOrder` |
| `POST /api/admin/tours` | Create a new 360° tour scene record |
| `GET /api/admin/tours/[id]` | Fetch full tour scene details including linked 3D products |
| `PATCH /api/admin/tours/[id]` | Update metadata, hotspots, story blocks, metrics, URL, linked products, or status |
| `DELETE /api/admin/tours/[id]` | Delete tour scene and mark associated storage assets as `ORPHAN` |
| `POST /api/admin/tours/[id]/upload-zip` | Stream-extract `.zip`, validate, upload to `tours/<slug>/v<ts>/`, and update `tourEntryUrl` |
| `POST /api/admin/tts/generate` | Synthesize Edge TTS `.mp3`, store in R2/Local, and attach `ttsAudioUrl` |
| `GET /api/admin/media` | List `MediaAsset` records with storage usage summary and status filter |
| `POST /api/admin/media/register` | Register `MediaAsset` metadata after a direct-to-R2 presigned `PUT` upload |
| `DELETE /api/admin/media/[id]` | Manually delete an `ORPHAN` asset (or full `TOUR_ZIP` prefix) from storage and DB |
| `POST /api/admin/media/cleanup` | Batch-purge all `ORPHAN` assets & tour prefixes older than 24 hours from R2/Local and DB |

---

## 5. Planned File Structure Additions

```text
src/
├── lib/
│   ├── tour-zip-extractor.ts          # Safe streaming .zip extraction + Zip-Slip guard + R2 batch upload
│   └── tts-generator.ts               # Shared Edge TTS synthesis + SHA-256 cache helper
├── app/
│   ├── api/admin/
│   │   ├── tours/
│   │   │   ├── route.ts
│   │   │   └── [id]/
│   │   │       ├── route.ts
│   │   │       └── upload-zip/route.ts
│   │   ├── tts/generate/route.ts
│   │   └── media/
│   │       ├── route.ts
│   │       ├── register/route.ts
│   │       ├── [id]/route.ts
│   │       └── cleanup/route.ts
│   └── admin/
│       ├── tours/
│       │   ├── page.tsx               # Tour 360° list table
│       │   ├── new/page.tsx           # Create new Tour 360° scene
│       │   └── [id]/page.tsx          # Hybrid Tour 360° editor + live iframe preview
│       └── media/
│           └── page.tsx               # Media library + orphan cleanup UI
```

---

## 6. Acceptance Criteria & Verification Checklist

- [ ] Admin can create, edit, reorder, publish/unpublish, and delete 360° scenes from `/admin/tours`, and changes reflect immediately on `/` and `/trai-nghiem-360/[id]`.
- [ ] Uploading a valid Pano2VR/krpano `.zip` extracts cleanly to `tours/<slug>/v<ts>/index.html` and renders interactively in both Admin preview and Public pages.
- [ ] Uploading a malicious `.zip` containing `../evil.txt` or `.php` files is rejected with a clear `400` validation error.
- [ ] Switching a scene to External URL mode works immediately with `vtour.cloud` links.
- [ ] Clicking generate in Edge TTS caches an `.mp3` file on storage (and Admin can also upload a custom `.mp3` voiceover) and plays instantly on the public detail page.
- [ ] Direct-to-R2 presigned uploads register `MediaAsset` rows via `/api/admin/media/register`.
- [ ] Replacing a `.glb` or `.zip` marks the previous `MediaAsset` as `ORPHAN`, and running `/api/admin/media/cleanup` removes both single objects and entire `TOUR_ZIP` prefixes cleanly via `deletePrefix()`.
