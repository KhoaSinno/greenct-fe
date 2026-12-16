export type ProductCategory = "all" | "craft" | "agri" | "heritage" | "eco";

export interface ProductItem {
  slug: string;
  name: string;
  category: Exclude<ProductCategory, "all">;
  categoryLabel: string;
  categoryColor: string;
  origin: string;
  verified: boolean;
  verifiedLabel: string;
  image: string;
  summary: string;
  story: string;
  /** Nội dung chuẩn để đọc bằng Edge TTS (tiếng Việt tự nhiên) */
  ttsScript: string;
  /** File .mp3 thuyết minh đã cache sẵn trên Storage/CDN (nếu có) */
  ttsAudioUrl?: string;
  producer: string;
  moq: string;
  certification: string;
  traceabilityCode: string;
  traceabilitySteps: { step: string; detail: string }[];
  /**
   * HƯỚNG DẪN THAY FILE 3D / AR THẬT:
   * - Copy file `.glb` (Web + Android AR) và `.usdz` (iOS Quick Look AR) vào `public/models/` hoặc upload qua `/admin/products`
   * - Nếu để trống `usdz`, `<model-viewer>` tự động xuất đúng file `.glb` sang `.usdz` trên iOS Quick Look để đảm bảo 100% khớp giữa Web, Android và iPhone.
   */
  glb: string;
  glbMobile?: string;
  usdz?: string;
  glbInfo: {
    triangles: string;
    dimensions: string;
    format: string;
  };
}

export const PRODUCT_CATEGORIES: {
  id: ProductCategory;
  label: string;
  dotColor?: string;
}[] = [
  { id: "all", label: "Tất cả sản phẩm" },
  { id: "craft", label: "Thủ công mỹ nghệ", dotColor: "var(--craft)" },
  { id: "heritage", label: "Mô hình Di sản", dotColor: "var(--agri)" },
  { id: "eco", label: "Kiến trúc & Nội thất xanh", dotColor: "var(--forest)" },
  { id: "agri", label: "Nông sản & OCOP", dotColor: "var(--orn)" },
];

const KHRONOS_CDN =
  "https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@main/Models";

/**
 * 4 sản phẩm mẫu cầm nắm được mang đậm chất văn hóa Việt Nam & miền Tây sông nước.
 * - Ảnh đại diện là ảnh render chính thức từ đúng file .glb (100% khớp hình 3D & AR).
 * - Không gắn file .usdz lệch: `<model-viewer>` tự động xuất chuẩn .usdz từ đúng .glb trên iOS Quick Look.
 */
export const PRODUCTS: ProductItem[] = [
  {
    slug: "den-bao-thuong-ho-cai-rang",
    name: "Đèn Bão Thương Hồ Chợ Nổi Cái Răng",
    category: "heritage",
    categoryLabel: "Mô hình Di sản",
    categoryColor: "var(--agri)",
    origin: "Quận Cái Răng, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Di sản Sông nước Tây Đô",
    image: "/images/prod-den-bao.jpg",
    summary:
      "Chiếc đèn bão cầm tay bằng kim loại và chao thủy tinh trong suốt — vật dụng gắn bó hơn một thế kỷ với những chuyến ghe bầu họp chợ lúc 4 giờ sáng trên sông Cần Thơ.",
    story:
      "Trước khi ánh điện phủ sáng ven sông Hậu, chiếc đèn bão treo trước mũi ghe bầu là tín hiệu quen thuộc của bà con thương hồ Chợ Nổi Cái Răng mỗi buổi tinh mơ. Thiết kế khung kim loại chắc chắn giúp ngọn lửa không tắt trước gió sông, nay được phục dựng thành quà tặng lưu niệm di sản và số hóa 3D sắc nét cho CANTHO GREEN EXPO 2027.",
    ttsScript:
      "Chào mừng bạn đến với CANTHO GREEN EXPO 2027. Đây là chiếc Đèn Bão Thương Hồ Chợ Nổi Cái Răng, vật dụng cầm tay gắn liền với nhịp sống sông nước hơn trăm năm của thành phố Cần Thơ. Với thân kim loại bền bỉ và bầu kính chắn gió sông, chiếc đèn từng soi sáng những chuyến ghe bầu chở đầy nông sản lúc bình minh. Mời bạn xoay mô hình 3D hoặc bấm Xem AR để đặt thử chiếc đèn lên bàn làm việc.",
    producer: "Làng nghề Cơ khí & Quà tặng Di sản Cái Răng",
    moq: "30 sản phẩm / bộ quà tặng lưu niệm",
    certification: "Sản phẩm Du lịch Tiêu biểu Cần Thơ",
    traceabilityCode: "CTGE-2027-HER-01",
    traceabilitySteps: [
      { step: "Tư liệu di sản", detail: "Phục dựng theo mẫu đèn bão truyền thống trên ghe bầu sông Cần Thơ" },
      { step: "Chế tác thủ công", detail: "Hoàn thiện khung kim loại chống gỉ và bầu kính chịu nhiệt" },
      { step: "Số hóa 3D PBR", detail: "Tái hiện chân thực độ bóng kim loại và độ trong suốt thủy tinh" },
      { step: "Trưng bày AR", detail: "Chuẩn hóa tỷ lệ cầm tay 1:1 cho Android Scene Viewer và iOS Quick Look" },
    ],
    glb: `${KHRONOS_CDN}/AnisotropyBarnLamp/glTF-Binary/AnisotropyBarnLamp.glb`,
    glbInfo: {
      triangles: "24,800",
      dimensions: "0.18m × 0.32m × 0.18m",
      format: "GLB (Web/Android) + Auto USDZ (iOS)",
    },
  },
  {
    slug: "tach-tra-su-miet-vuon-tay-do",
    name: "Tách Trà Sứ Thủ Công Miệt Vườn Tây Đô",
    category: "craft",
    categoryLabel: "Thủ công mỹ nghệ",
    categoryColor: "var(--craft)",
    origin: "Quận Bình Thủy, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Đã xác minh OCOP 4★",
    image: "/images/prod-tach-tra.jpg",
    summary:
      "Bộ tách trà sứ trắng ngọc kèm đĩa lót cầm tay gọn nhẹ, tôn vinh nét văn hóa thưởng trà sen và trà mãng cầu hiếu khách của người dân miền Tây Nam Bộ.",
    story:
      "Ở miệt vườn Cần Thơ, chén trà ấm luôn là lời chào đầu tiên khi khách ghé thăm nhà cổ Bình Thủy hay vườn cây ăn trái Phong Điền. Tách trà được tạo dáng thanh mảnh, lớp men sứ bán trong mờ giúp giữ nhiệt lâu và phản chiếu ánh sáng dịu nhẹ, mang đến trải nghiệm thưởng trà xanh thanh tao.",
    ttsScript:
      "Đây là Tách Trà Sứ Thủ Công Miệt Vườn Tây Đô, đại diện cho nét văn hóa thưởng trà hiếu khách của người dân Cần Thơ. Chiếc tách sứ trắng ngọc kèm đĩa lót có thiết kế nhỏ gọn cầm vừa tay, thích hợp dùng cùng trà mãng cầu Phong Điền và trà sen đồng quê. Hãy mở chế độ Xem 3D hoặc Xem AR để quan sát độ mịn của lớp men sứ ở mọi góc nhìn.",
    producer: "Xưởng Gốm Sứ Nghệ thuật Bình Thủy",
    moq: "50 bộ / đơn hàng doanh nghiệp",
    certification: "OCOP 4 Sao · An toàn thực phẩm",
    traceabilityCode: "CTGE-2027-CRF-02",
    traceabilitySteps: [
      { step: "Tuyển đất cao lanh", detail: "Nguyên liệu đất sạch lọc mịn không chì, an toàn sức khỏe" },
      { step: "Tạo hình & Tráng men", detail: "Phủ men trắng ngọc mịn, giữ nhiệt tối ưu khi pha trà" },
      { step: "Nung lò gas sạch", detail: "Nung ở 1.260°C giúp giảm phát thải và tăng độ bền cơ học" },
      { step: "Số hóa 3D/AR", detail: "Chuẩn hóa mô hình 2.4 MB siêu nhẹ, mở tức thì trên 4G" },
    ],
    glb: `${KHRONOS_CDN}/DiffuseTransmissionTeacup/glTF-Binary/DiffuseTransmissionTeacup.glb`,
    glbInfo: {
      triangles: "18,400",
      dimensions: "0.14m × 0.09m × 0.14m",
      format: "GLB (Web/Android) + Auto USDZ (iOS)",
    },
  },
  {
    slug: "lo-hoa-nghe-thuat-lang-hoa-mien-tay",
    name: "Lọ Hoa Thủy Tinh Nghệ Thuật Làng Hoa Miền Tây",
    category: "eco",
    categoryLabel: "Kiến trúc & Nội thất xanh",
    categoryColor: "var(--forest)",
    origin: "Huyện Phong Điền, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Thủ công Xanh Tiêu biểu",
    image: "/images/prod-lo-hoa.jpg",
    summary:
      "Lọ hoa thủy tinh tái chế trong suốt cắm cành hoa tươi miệt vườn, kết hợp nghệ thuật thổi thủy tinh tinh xảo và tinh thần sống xanh bền vững vùng sông nước.",
    story:
      "Lấy cảm hứng từ sắc hoa rực rỡ mỗi độ xuân về tại các làng hoa kiểng Cần Thơ và Đồng bằng sông Cửu Long, chiếc lọ thủy tinh cầm tay được tái chế từ phôi thủy tinh sạch, kết hợp dáng bình mềm mại như dòng phù sa sông Hậu. Khi đặt trong không gian phòng khách bằng AR, bạn có thể cảm nhận rõ độ khúc xạ ánh sáng tự nhiên qua lớp kính và cành hoa.",
    ttsScript:
      "Xin giới thiệu Lọ Hoa Thủy Tinh Nghệ Thuật Làng Hoa Miền Tây đến từ huyện Phong Điền, thành phố Cần Thơ. Bình được chế tác từ thủy tinh tái chế trong suốt, nâng niu vẻ đẹp tự nhiên của những cành hoa miệt vườn Nam Bộ. Với dung lượng mô hình 3D chỉ 1,7 megabyte, bạn có thể bấm Xem 3D hoặc Xem AR để đặt thử bình hoa ngay trên bàn của mình.",
    producer: "HTX Sinh vật cảnh & Thủ công Xanh Phong Điền",
    moq: "40 sản phẩm / đơn hàng trang trí",
    certification: "Sản phẩm Xanh Thân thiện Môi trường",
    traceabilityCode: "CTGE-2027-ECO-03",
    traceabilitySteps: [
      { step: "Thủy tinh tái chế", detail: "Thu gom và tinh luyện phôi thủy tinh sạch đạt độ trong cao" },
      { step: "Thổi tạo dáng", detail: "Tạo hình thủ công nhỏ gọn, dễ cầm nắm và trưng bày bàn trà" },
      { step: "Cắm hoa miệt vườn", detail: "Kết hợp hoa kiểng đặc trưng từ các nhà vườn sinh thái Cần Thơ" },
      { step: "Số hóa 3D/AR", detail: "Mô phỏng chuẩn khúc xạ thủy tinh trên nền tảng Web & Mobile AR" },
    ],
    glb: `${KHRONOS_CDN}/GlassVaseFlowers/glTF-Binary/GlassVaseFlowers.glb`,
    glbInfo: {
      triangles: "21,600",
      dimensions: "0.16m × 0.28m × 0.16m",
      format: "GLB (Web/Android) + Auto USDZ (iOS)",
    },
  },
  {
    slug: "tuong-rong-ngoc-my-nghe-cuu-long",
    name: "Tượng Rồng Ngọc Mỹ Nghệ Chín Rồng (Cửu Long)",
    category: "agri",
    categoryLabel: "Nông sản & OCOP",
    categoryColor: "var(--orn)",
    origin: "Quận Ninh Kiều, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Quà tặng Ngoại giao OCOP 5★",
    image: "/images/prod-tuong-rong.png",
    summary:
      "Tác phẩm điêu khắc tượng Rồng ngọc lục bảo cầm tay tinh xảo, biểu tượng cho vùng đất Chín Rồng trù phú và khát vọng vươn xanh của Đồng bằng sông Cửu Long.",
    story:
      "Tên gọi Cửu Long bắt nguồn từ chín nhánh sông uốn lượn như chín con rồng mang phù sa bồi đắp cho Tây Đô trù phú. Tác phẩm tượng Rồng sắc ngọc xanh lục bảo được chế tác tỉ mỉ từng vảy rồng và dáng uốn lượn uyển chuyển, là vật phẩm lưu niệm cao cấp đại diện cho bản sắc Cần Thơ tại CANTHO GREEN EXPO 2027.",
    ttsScript:
      "Đây là Tượng Rồng Ngọc Mỹ Nghệ Chín Rồng, tác phẩm điêu khắc thủ công mang đậm biểu tượng vùng đất Cửu Long trù phú tại quận Ninh Kiều, thành phố Cần Thơ. Tượng nổi bật với sắc ngọc xanh lục bảo xuyên sáng cùng đường nét uốn lượn tinh xảo. Mời bạn xoay mô hình 3D hoặc trải nghiệm Xem AR để chiêm ngưỡng tác phẩm ngay trong lòng bàn tay.",
    producer: "Hội Nghệ nhân Mỹ nghệ Tây Đô",
    moq: "10 tác phẩm / quà tặng ngoại giao",
    certification: "OCOP 5 Sao · Tác phẩm Mỹ nghệ Tiêu biểu",
    traceabilityCode: "CTGE-2027-CUL-04",
    traceabilitySteps: [
      { step: "Phác thảo biểu tượng", detail: "Lấy cảm hứng từ hình tượng Chín Rồng sông Cửu Long" },
      { step: "Điêu khắc chi tiết", detail: "Chạm trổ tỉ mỉ từng vảy rồng và đánh bóng sắc ngọc lục bảo" },
      { step: "Kiểm định chất lượng", detail: "Đóng hộp quà tặng sinh thái đạt chuẩn ngoại giao EXPO 2027" },
      { step: "Số hóa 3D/AR", detail: "Hiệu ứng xuyên sáng ngọc chuẩn PBR cho Web, Android và iOS" },
    ],
    glb: `${KHRONOS_CDN}/DragonAttenuation/glTF-Binary/DragonAttenuation.glb`,
    glbInfo: {
      triangles: "48,500",
      dimensions: "0.24m × 0.16m × 0.11m",
      format: "GLB (Web/Android) + Auto USDZ (iOS)",
    },
  },
];

export function getProductBySlug(slug: string): ProductItem | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}
