export type HealthSeverity = "ok" | "warn" | "error";

export interface HealthCheckItem {
  id: string;
  label: string;
  severity: HealthSeverity;
  value: string;
  message: string;
}

export interface GlbHealthReport {
  valid: boolean; // false only when hard-blocked (invalid magic bytes / corrupted)
  fileName: string;
  fileSizeBytes: number;
  fileSizeMB: number;
  triangles: number | null;
  dimensions: string | null; // e.g., "0.35m × 0.35m × 0.58m"
  maxDimensionMeters: number | null;
  maxTexturePx: number | null;
  textureCount: number;
  hasDraco: boolean;
  checks: HealthCheckItem[];
}

interface GltfAccessor {
  count?: number;
  type?: string;
  min?: number[];
  max?: number[];
}

interface GltfPrimitive {
  indices?: number;
  attributes?: { POSITION?: number };
  mode?: number;
}

interface GltfMesh {
  primitives?: GltfPrimitive[];
}

interface GltfImage {
  bufferView?: number;
  mimeType?: string;
}

interface GltfBufferView {
  byteOffset?: number;
  byteLength?: number;
}

interface GltfJson {
  extensionsUsed?: string[];
  accessors?: GltfAccessor[];
  meshes?: GltfMesh[];
  images?: GltfImage[];
  bufferViews?: GltfBufferView[];
}

function formatMB(bytes: number): number {
  return Math.round((bytes / (1024 * 1024)) * 100) / 100;
}

async function getImageDimensions(
  bytes: Uint8Array,
  mimeType: string
): Promise<{ width: number; height: number } | null> {
  if (typeof createImageBitmap !== "function") return null;
  try {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], { type: mimeType || "image/png" });
    const bitmap = await createImageBitmap(blob);
    const result = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return result;
  } catch {
    return null;
  }
}

/**
 * Client-side 6-point 3D Health Check for .glb files.
 * Keeps the original file untouched while surfacing actionable warnings.
 */
export async function inspectGlbFile(
  file: File,
  hasUsdzPaired: boolean
): Promise<GlbHealthReport> {
  const checks: HealthCheckItem[] = [];
  const fileSizeMB = formatMB(file.size);

  const buffer = await file.arrayBuffer();
  const view = new DataView(buffer);

  // 1. Magic bytes validation: 0x46546C67 === "glTF" (little-endian)
  if (buffer.byteLength < 20) {
    return {
      valid: false,
      fileName: file.name,
      fileSizeBytes: file.size,
      fileSizeMB,
      triangles: null,
      dimensions: null,
      maxDimensionMeters: null,
      maxTexturePx: null,
      textureCount: 0,
      hasDraco: false,
      checks: [
        {
          id: "magic",
          label: "Định dạng file (GLB)",
          severity: "error",
          value: "Không hợp lệ",
          message:
            "File quá nhỏ hoặc bị hỏng, không đúng chuẩn nhị phân glTF (.glb).",
        },
      ],
    };
  }

  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);

  if (magic !== 0x46546c67 || version !== 2) {
    return {
      valid: false,
      fileName: file.name,
      fileSizeBytes: file.size,
      fileSizeMB,
      triangles: null,
      dimensions: null,
      maxDimensionMeters: null,
      maxTexturePx: null,
      textureCount: 0,
      hasDraco: false,
      checks: [
        {
          id: "magic",
          label: "Định dạng file (GLB)",
          severity: "error",
          value: "Sai định dạng",
          message:
            "Magic bytes không phải glTF 2.0 (.glb). Có thể file bị đổi đuôi từ .fbx/.obj — trình duyệt và AR không thể hiển thị.",
        },
      ],
    };
  }

  checks.push({
    id: "magic",
    label: "Định dạng file (GLB)",
    severity: "ok",
    value: "glTF 2.0 hợp lệ",
    message: "Chuẩn nhị phân .glb hợp lệ cho Web và Android AR.",
  });

  // Parse JSON chunk (chunk 0) and optional BIN chunk (chunk 1)
  const chunk0Length = view.getUint32(12, true);
  const chunk0Type = view.getUint32(16, true);

  let gltf: GltfJson = {};
  let binOffset = 0;

  if (chunk0Type === 0x4e4f534a && 20 + chunk0Length <= buffer.byteLength) {
    const jsonBytes = new Uint8Array(buffer, 20, chunk0Length);
    try {
      const jsonText = new TextDecoder("utf-8").decode(jsonBytes);
      gltf = JSON.parse(jsonText) as GltfJson;
    } catch {
      return {
        valid: false,
        fileName: file.name,
        fileSizeBytes: file.size,
        fileSizeMB,
        triangles: null,
        dimensions: null,
        maxDimensionMeters: null,
        maxTexturePx: null,
        textureCount: 0,
        hasDraco: false,
        checks: [
          {
            id: "magic",
            label: "Cấu trúc JSON GLB",
            severity: "error",
            value: "Lỗi cấu trúc",
            message: "Không thể đọc metadata JSON bên trong file .glb.",
          },
        ],
      };
    }
  }

  const chunk1HeaderOffset = 20 + chunk0Length;
  if (chunk1HeaderOffset + 8 <= buffer.byteLength) {
    const chunk1Type = view.getUint32(chunk1HeaderOffset + 4, true);
    if (chunk1Type === 0x004e4942) {
      binOffset = chunk1HeaderOffset + 8;
    }
  }

  // 2. File size check
  if (fileSizeMB > 25) {
    checks.push({
      id: "size",
      label: "Dung lượng file",
      severity: "error",
      value: `${fileSizeMB} MB`,
      message:
        "File quá nặng (>25 MB) — sẽ tải rất chậm trên 4G. Khuyến nghị tối ưu dưới 15 MB (bạn vẫn có thể tải lên bản gốc).",
    });
  } else if (fileSizeMB > 10) {
    checks.push({
      id: "size",
      label: "Dung lượng file",
      severity: "warn",
      value: `${fileSizeMB} MB`,
      message:
        "File hơi nặng (10–25 MB). Khuyên cung cấp thêm bản Mobile nhẹ hơn hoặc nén dưới 10 MB.",
    });
  } else {
    checks.push({
      id: "size",
      label: "Dung lượng file",
      severity: "ok",
      value: `${fileSizeMB} MB`,
      message: "Dung lượng tối ưu, tải nhanh trên cả Wi-Fi và 4G.",
    });
  }

  // 3. Triangle count & 5. Real-world bounding box dimensions
  const accessors = gltf.accessors ?? [];
  const meshes = gltf.meshes ?? [];
  let triangles = 0;
  let minX = Infinity,
    minY = Infinity,
    minZ = Infinity;
  let maxX = -Infinity,
    maxY = -Infinity,
    maxZ = -Infinity;

  for (const mesh of meshes) {
    for (const prim of mesh.primitives ?? []) {
      const mode = prim.mode ?? 4; // 4 = TRIANGLES
      if (mode === 4) {
        if (typeof prim.indices === "number" && accessors[prim.indices]?.count) {
          triangles += Math.floor((accessors[prim.indices].count ?? 0) / 3);
        } else if (
          typeof prim.attributes?.POSITION === "number" &&
          accessors[prim.attributes.POSITION]?.count
        ) {
          triangles += Math.floor(
            (accessors[prim.attributes.POSITION].count ?? 0) / 3
          );
        }
      }
      if (typeof prim.attributes?.POSITION === "number") {
        const pos = accessors[prim.attributes.POSITION];
        if (pos?.min && pos.min.length >= 3 && pos?.max && pos.max.length >= 3) {
          minX = Math.min(minX, pos.min[0]);
          minY = Math.min(minY, pos.min[1]);
          minZ = Math.min(minZ, pos.min[2]);
          maxX = Math.max(maxX, pos.max[0]);
          maxY = Math.max(maxY, pos.max[1]);
          maxZ = Math.max(maxZ, pos.max[2]);
        }
      }
    }
  }

  // Polycount check
  if (triangles > 250_000) {
    checks.push({
      id: "triangles",
      label: "Số lượng tam giác",
      severity: "error",
      value: triangles.toLocaleString("vi-VN"),
      message:
        "Lưới 3D quá dày (>250.000 tam giác) — dễ gây giật lag trên điện thoại tầm trung.",
    });
  } else if (triangles > 100_000) {
    checks.push({
      id: "triangles",
      label: "Số lượng tam giác",
      severity: "warn",
      value: triangles.toLocaleString("vi-VN"),
      message:
        "Số tam giác khá cao (>100.000). Nên kiểm tra độ mượt trên điện thoại.",
    });
  } else {
    checks.push({
      id: "triangles",
      label: "Số lượng tam giác",
      severity: "ok",
      value: triangles > 0 ? triangles.toLocaleString("vi-VN") : "Không xác định",
      message: "Độ chi tiết lưới phù hợp để hiển thị mượt trên Web & Mobile.",
    });
  }

  // 4. Texture resolution check
  const images = gltf.images ?? [];
  const bufferViews = gltf.bufferViews ?? [];
  let maxTexturePx: number | null = null;

  if (binOffset > 0 && images.length > 0) {
    for (const img of images) {
      if (typeof img.bufferView !== "number") continue;
      const bv = bufferViews[img.bufferView];
      if (!bv || typeof bv.byteLength !== "number") continue;
      const start = binOffset + (bv.byteOffset ?? 0);
      if (start + bv.byteLength > buffer.byteLength) continue;
      const imgBytes = new Uint8Array(buffer, start, bv.byteLength);
      const dims = await getImageDimensions(
        imgBytes,
        img.mimeType ?? "image/png"
      );
      if (dims) {
        const biggest = Math.max(dims.width, dims.height);
        maxTexturePx =
          maxTexturePx === null ? biggest : Math.max(maxTexturePx, biggest);
      }
    }
  }

  if (maxTexturePx !== null && maxTexturePx >= 8192) {
    checks.push({
      id: "textures",
      label: "Độ phân giải Texture",
      severity: "error",
      value: `${maxTexturePx}px (${images.length} ảnh)`,
      message:
        "Phát hiện texture 8K — rất dễ gây tràn RAM / văng trình duyệt Safari trên iPhone.",
    });
  } else if (maxTexturePx !== null && maxTexturePx >= 4096) {
    checks.push({
      id: "textures",
      label: "Độ phân giải Texture",
      severity: "warn",
      value: `${maxTexturePx}px (${images.length} ảnh)`,
      message:
        "Texture 4K khá nặng VRAM trên di động. Khuyến nghị 2048px cho bản web.",
    });
  } else {
    checks.push({
      id: "textures",
      label: "Độ phân giải Texture",
      severity: "ok",
      value:
        maxTexturePx !== null
          ? `${maxTexturePx}px (${images.length} ảnh)`
          : `${images.length} ảnh`,
      message: "Độ phân giải texture an toàn cho điện thoại & trình duyệt.",
    });
  }

  // 5. Real-world AR dimensions check
  let dimensions: string | null = null;
  let maxDimensionMeters: number | null = null;
  if (Number.isFinite(minX) && Number.isFinite(maxX)) {
    const w = Math.abs(maxX - minX);
    const h = Math.abs(maxY - minY);
    const d = Math.abs(maxZ - minZ);
    maxDimensionMeters = Math.max(w, h, d);
    dimensions = `${w.toFixed(2)}m × ${h.toFixed(2)}m × ${d.toFixed(2)}m`;

    if (maxDimensionMeters > 5 || maxDimensionMeters < 0.05) {
      checks.push({
        id: "dimensions",
        label: "Kích thước chuẩn AR",
        severity: "warn",
        value: dimensions,
        message:
          maxDimensionMeters > 5
            ? "Kích thước lớn hơn 5 mét — kiểm tra lại đơn vị export (có thể bị xuất nhầm cm thành m khi đặt AR)."
            : "Kích thước rất nhỏ (<5 cm) — khi mở AR vật thể có thể khó nhìn thấy.",
      });
    } else {
      checks.push({
        id: "dimensions",
        label: "Kích thước chuẩn AR",
        severity: "ok",
        value: dimensions,
        message: "Tỷ lệ vật thể phù hợp khi đặt AR thực tế trên sàn/bàn.",
      });
    }
  }

  // 6. Draco compression & iOS USDZ pairing check
  const hasDraco = (gltf.extensionsUsed ?? []).includes(
    "KHR_draco_mesh_compression"
  );
  if (!hasUsdzPaired) {
    checks.push({
      id: "ar-pair",
      label: "Cặp AR Android/iOS & Draco",
      severity: "warn",
      value: hasDraco ? "Đã nén Draco · Thiếu USDZ" : "Chưa nén Draco · Thiếu USDZ",
      message:
        "Chưa có file .usdz đi kèm — người dùng iPhone/iPad cần file .usdz để mở AR Quick Look chuẩn vật liệu.",
    });
  } else if (!hasDraco && fileSizeMB > 8) {
    checks.push({
      id: "ar-pair",
      label: "Cặp AR Android/iOS & Draco",
      severity: "warn",
      value: "Đủ USDZ · Chưa nén Draco",
      message:
        "Đã đủ cặp GLB + USDZ. Có thể bật nén Draco khi export để giảm 60–80% dung lượng.",
    });
  } else {
    checks.push({
      id: "ar-pair",
      label: "Cặp AR Android/iOS & Draco",
      severity: "ok",
      value: hasDraco ? "Đủ USDZ · Đã nén Draco" : "Đủ cặp GLB + USDZ",
      message: "Sẵn sàng hiển thị 3D và AR chuẩn trên Web, Android và iOS.",
    });
  }

  return {
    valid: true,
    fileName: file.name,
    fileSizeBytes: file.size,
    fileSizeMB,
    triangles: triangles > 0 ? triangles : null,
    dimensions,
    maxDimensionMeters,
    maxTexturePx,
    textureCount: images.length,
    hasDraco,
    checks,
  };
}

/**
 * Lightweight validation for iOS .usdz files (PK zip magic bytes + size warning).
 */
export async function inspectUsdzFile(file: File): Promise<HealthCheckItem> {
  const sizeMB = formatMB(file.size);
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const isZip = head[0] === 0x50 && head[1] === 0x4b; // "PK"
  if (!isZip) {
    return {
      id: "usdz",
      label: "File iOS AR (.usdz)",
      severity: "error",
      value: "Sai định dạng",
      message: "File .usdz không hợp lệ (thiếu chữ ký ZIP chuẩn của Apple USDZ).",
    };
  }
  if (sizeMB > 25) {
    return {
      id: "usdz",
      label: "File iOS AR (.usdz)",
      severity: "warn",
      value: `${sizeMB} MB`,
      message:
        "File .usdz khá nặng (>25 MB), có thể mất vài giây tải khi mở AR Quick Look trên iPhone.",
    };
  }
  return {
    id: "usdz",
    label: "File iOS AR (.usdz)",
    severity: "ok",
    value: `${sizeMB} MB`,
    message: "File .usdz hợp lệ cho AR Quick Look trên iPhone/iPad.",
  };
}
