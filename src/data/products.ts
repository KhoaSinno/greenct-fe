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
   * - Copy file `.glb` (Web + Android AR) và `.usdz` (iOS Quick Look AR) vào thư mục `public/models/`
   * - Đổi đường dẫn bên dưới thành ví dụ: glb: "/models/den-tre.glb", usdz: "/models/den-tre.usdz"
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

/**
 * Các link model mẫu phía dưới dùng kho mẫu chính thức của Google Model Viewer
 * (có sẵn cả .glb và .usdz) để chạy thử ngay Xem 3D & Xem AR trên Web/Android/iOS.
 * Khi có file thật, chỉ cần thay bằng "/models/ten-file.glb" và "/models/ten-file.usdz".
 */
export const PRODUCTS: ProductItem[] = [
  {
    slug: "den-tre-dan-sinh-thai-tay-do",
    name: "Đèn Tre Đan Sinh Thái Tây Đô",
    category: "eco",
    categoryLabel: "Kiến trúc & Nội thất xanh",
    categoryColor: "var(--forest)",
    origin: "Quận Bình Thủy, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Đã xác minh OCOP 4★",
    image: "/images/prod-den-tre.jpg",
    summary:
      "Tác phẩm đèn tre đan thủ công kết hợp kết cấu đan mắt cáo truyền thống và ánh sáng LED tiết kiệm năng lượng, đại diện cho lối sống xanh ĐBSCL.",
    story:
      "Được chế tác hoàn toàn từ tre tầm vông trưởng thành vùng Tây Nam Bộ qua 14 công đoạn xử lý chống mối mọt tự nhiên bằng phương pháp ngâm bùn và hun khói hữu cơ. Từng nan tre uốn cong mềm mại tạo hiệu ứng bóng đổ như ánh nắng xuyên qua tán lá vườn cây Cần Thơ, hoàn toàn phân hủy sinh học và thân thiện môi trường.",
    ttsScript:
      "Chào mừng bạn đến với CANTHO GREEN EXPO 2027. Đây là tác phẩm Đèn Tre Đan Sinh Thái Tây Đô, sản phẩm tiêu biểu đến từ quận Bình Thủy, thành phố Cần Thơ. Đèn được chế tác thủ công từ tre tầm vông tự nhiên, kết hợp kỹ thuật đan mắt cáo truyền thống giúp tạo nên ánh sáng ấm áp, tiết kiệm điện và thân thiện môi trường. Bạn có thể xoay mô hình 3D hoặc bấm Xem AR để đặt thử chiếc đèn ngay trong không gian phòng của mình.",
    producer: "HTX Mỹ nghệ Tre Xanh Bình Thủy",
    moq: "50 sản phẩm / đơn hàng xuất khẩu",
    certification: "OCOP 4 Sao · FSC Bamboo",
    traceabilityCode: "CTGE-2027-ECO-01",
    traceabilitySteps: [
      { step: "Vùng nguyên liệu", detail: "Tre tầm vông hữu cơ thu hoạch bền vững tại ĐBSCL" },
      { step: "Xử lý sinh học", detail: "Sấy nhiệt và xử lý tự nhiên không hóa chất độc hại" },
      { step: "Đan thủ công", detail: "Nghệ nhân làng nghề Bình Thủy hoàn thiện trong 36 giờ" },
      { step: "Số hóa 3D/AR", detail: "Quét 3D chuẩn tỷ lệ thực 1:1 cho triển lãm CANTHO GREEN EXPO 2027" },
    ],
    glb: "https://modelviewer.dev/shared-assets/models/glTF-Sample-Assets/Models/Lantern/glTF-Binary/Lantern.glb",
    usdz: "https://modelviewer.dev/shared-assets/models/Astronaut.usdz",
    glbInfo: {
      triangles: "14,200",
      dimensions: "0.35m × 0.35m × 0.58m",
      format: "GLB (Android/Web) + USDZ (iOS)",
    },
  },
  {
    slug: "binh-gom-hoa-tiet-song-hau",
    name: "Bình Gốm Mỹ Nghệ Họa Tiết Sông Hậu",
    category: "craft",
    categoryLabel: "Thủ công mỹ nghệ",
    categoryColor: "var(--craft)",
    origin: "Quận Ninh Kiều, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Do đơn vị cung cấp",
    image: "/images/prod-gom-cantho.jpg",
    summary:
      "Bình gốm thủ công men ngọc kết hợp đất phù sa sông Hậu, chạm nổi họa tiết hoa sen và sóng nước đặc trưng vùng đất Tây Đô.",
    story:
      "Mỗi chiếc bình gốm là sự hòa quyện giữa đất sét phù sa mịn của lưu vực sông Hậu và lớp men tro trấu tự nhiên nung ở nhiệt độ 1.250 độ C. Hoa văn cánh sen và những đường sóng lượn được nghệ nhân khắc tay hoàn toàn trước khi vào lò, tạo nên sắc men trầm ấm mang đậm hơi thở văn hóa miệt vườn Nam Bộ.",
    ttsScript:
      "Đây là Bình Gốm Mỹ Nghệ Họa Tiết Sông Hậu, tác phẩm thủ công tinh xảo của nghệ nhân thành phố Cần Thơ. Bình được tạo hình từ đất sét phù sa sông Hậu và phủ lớp men tro trấu tự nhiên, nổi bật với họa tiết hoa sen cùng những đường sóng nước mềm mại. Mời bạn bấm vào nút Xem 3D để quan sát chi tiết từng đường khắc nổi, hoặc trải nghiệm Xem AR ngay trên bàn làm việc.",
    producer: "Xưởng Gốm Nghệ thuật Tây Đô",
    moq: "20 sản phẩm / bộ sưu tập",
    certification: "Sản phẩm Công nghiệp Nông thôn Tiêu biểu",
    traceabilityCode: "CTGE-2027-CRF-02",
    traceabilitySteps: [
      { step: "Tuyển chọn đất", detail: "Đất sét phù sa lọc mịn tự nhiên vùng hạ lưu sông Hậu" },
      { step: "Tạo hình & Khắc tay", detail: "Chạm khắc thủ công hoa văn sen và sóng nước" },
      { step: "Nung men tro", detail: "Nung lò gas sạch giảm khí thải ở 1.250°C" },
      { step: "Kiểm định & Trưng bày", detail: "Chứng nhận chất lượng và dựng mô hình 3D độ nét cao" },
    ],
    glb: "https://modelviewer.dev/shared-assets/models/glTF-Sample-Assets/Models/MaterialsVariantsShoe/glTF-Binary/MaterialsVariantsShoe.glb",
    usdz: "https://modelviewer.dev/shared-assets/models/Astronaut.usdz",
    glbInfo: {
      triangles: "28,450",
      dimensions: "0.28m × 0.28m × 0.45m",
      format: "GLB (Android/Web) + USDZ (iOS)",
    },
  },
  {
    slug: "mo-hinh-ghe-cho-noi-cai-rang",
    name: "Mô Hình Ghe Bầu Chợ Nổi Cái Răng",
    category: "heritage",
    categoryLabel: "Mô hình Di sản",
    categoryColor: "var(--agri)",
    origin: "Quận Cái Răng, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Di sản Văn hóa Phi vật thể",
    image: "/images/prod-thuyen-cairang.jpg",
    summary:
      "Mô hình 3D tỉ lệ chuẩn của chiếc ghe bầu thương hồ Chợ Nổi Cái Răng — biểu tượng văn hóa sông nước hơn 100 năm tuổi của Cần Thơ.",
    story:
      "Chợ Nổi Cái Răng được công nhận là Di sản văn hóa phi vật thể quốc gia. Chiếc ghe bầu với cây 'bẹo' treo nông sản trước mũi là nét sáng tạo độc đáo của cư dân miền sông nước. Phiên bản mô hình gỗ mỹ nghệ và bản số hóa 3D giúp du khách quốc tế chiêm ngưỡng trọn vẹn kết cấu mũi ghe, khoang chở trái cây và mái lá truyền thống.",
    ttsScript:
      "Xin giới thiệu Mô Hình Ghe Bầu Chợ Nổi Cái Răng, biểu tượng văn hóa sông nước đặc trưng của thành phố Cần Thơ. Chiếc ghe tái hiện chân thực hình ảnh thương hồ miền Tây với cây bẹo treo trái cây trước mũi và khoang hàng đầy ắp nông sản miệt vườn. Hãy mở chế độ Xem 3D hoặc Xem AR để quan sát mọi góc cạnh của di sản sông nước Cái Răng.",
    producer: "Bảo tàng Số & Làng nghề Đóng ghe Cần Thơ",
    moq: "10 mô hình / đơn hàng quà tặng ngoại giao",
    certification: "Di sản Văn hóa Phi vật thể Quốc gia",
    traceabilityCode: "CTGE-2027-HER-03",
    traceabilitySteps: [
      { step: "Khảo sát di sản", detail: "Đo đạc thực tế ghe bầu truyền thống tại Chợ Nổi Cái Răng" },
      { step: "Chế tác thủ công", detail: "Gỗ sao vườn tái chế kết hợp mây tre đan tỉ mỉ" },
      { step: "Số hóa Photogrammetry", detail: "Dựng mô hình 3D giữ nguyên vân gỗ và màu sắc tự nhiên" },
      { step: "Triển lãm toàn cầu", detail: "Tích hợp AR & thuyết minh đa phương tiện tại EXPO 2027" },
    ],
    glb: "https://modelviewer.dev/shared-assets/models/NeilArmstrong.glb",
    usdz: "https://modelviewer.dev/shared-assets/models/Astronaut.usdz",
    glbInfo: {
      triangles: "42,100",
      dimensions: "0.60m × 0.22m × 0.24m",
      format: "GLB (Android/Web) + USDZ (iOS)",
    },
  },
  {
    slug: "bo-qua-tang-ocop-nong-san-xanh",
    name: "Bộ Quà Tặng OCOP Nông Sản Xanh Cần Thơ",
    category: "agri",
    categoryLabel: "Nông sản & OCOP",
    categoryColor: "var(--orn)",
    origin: "Huyện Phong Điền & Cờ Đỏ, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Đã xác minh OCOP 5★",
    image: "/images/prod-nongsan-ocop.jpg",
    summary:
      "Hộp quà sinh thái kết hợp gạo thơm lúa sạch, trà mãng cầu Phong Điền và mật ong hoa nhãn trong bao bì giấy kraft & mây tre tái chế 100%.",
    story:
      "Bộ quà tặng được thiết kế riêng cho CANTHO GREEN EXPO 2027 nhằm tôn vinh chuỗi giá trị nông nghiệp phát thải thấp tại ĐBSCL. Toàn bộ nguyên liệu đạt chuẩn VietGAP, đóng gói không nhựa dùng một lần, có mã QR truy xuất minh bạch từ cánh đồng lúa Cờ Đỏ và vườn mãng cầu Phong Điền tới tay người tiêu dùng.",
    ttsScript:
      "Bộ Quà Tặng OCOP Nông Sản Xanh Cần Thơ quy tụ những tinh hoa nông nghiệp bền vững của vùng đất Tây Đô, bao gồm gạo thơm canh tác giảm phát thải, trà mãng cầu Phong Điền và mật ong hoa nhãn nguyên chất. Bao bì được làm hoàn toàn từ giấy kraft và mây tre thân thiện môi trường, sẵn sàng cho trải nghiệm xem bao bì 3D và thực tế tăng cường AR.",
    producer: "Liên minh HTX Nông nghiệp Xanh Cần Thơ",
    moq: "100 hộp / đơn hàng doanh nghiệp",
    certification: "VietGAP · GlobalG.A.P · OCOP",
    traceabilityCode: "CTGE-2027-AGR-04",
    traceabilitySteps: [
      { step: "Canh tác xanh", detail: "Quy trình 1 phải 5 giảm, tưới ướt khô xen kẽ giảm khí mê-tan" },
      { step: "Chế biến sâu", detail: "Sấy lạnh giữ trọn hương vị và dưỡng chất tự nhiên" },
      { step: "Đóng gói sinh thái", detail: "100% bao bì giấy tái chế và hộp đan tre thủ công" },
      { step: "Truy xuất QR & 3D", detail: "Minh bạch nhật ký đồng ruộng trực tiếp trên trang sản phẩm" },
    ],
    glb: "https://modelviewer.dev/shared-assets/models/glTF-Sample-Assets/Models/SheenChair/glTF-Binary/SheenChair.glb",
    usdz: "https://modelviewer.dev/shared-assets/models/Astronaut.usdz",
    glbInfo: {
      triangles: "19,800",
      dimensions: "0.36m × 0.26m × 0.14m",
      format: "GLB (Android/Web) + USDZ (iOS)",
    },
  },
];

export function getProductBySlug(slug: string): ProductItem | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}
