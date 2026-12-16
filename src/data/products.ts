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
  /** Nội dung chuẩn để đọc bằng TTS tiếng Việt */
  ttsScript: string;
  /** File .mp3 thuyết minh đã cache sẵn trên Storage/CDN (nếu có) */
  ttsAudioUrl?: string;
  producer: string;
  moq: string;
  certification: string;
  traceabilityCode: string;
  traceabilitySteps: { step: string; detail: string }[];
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
  { id: "all", label: "Tất cả sản phẩm (8)" },
  { id: "agri", label: "Khu 1 · Vườn xanh nông nghiệp", dotColor: "var(--orn)" },
  { id: "eco", label: "Khu 2 · Công viên & Làng hoa", dotColor: "var(--forest)" },
  { id: "craft", label: "Khu 3 · Trà đạo & Mỹ nghệ", dotColor: "var(--craft)" },
  { id: "heritage", label: "Di sản Tây Đô", dotColor: "var(--agri)" },
];

const KHRONOS_CDN =
  "https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@main/Models";

/**
 * 6 sản phẩm 3D sắc nét gắn kết trực tiếp với 3 khu vực Tour 360° (2 sản phẩm / khu vực):
 * - Khu 1 (Vườn Xanh Nông Nghiệp): Chậu Cây Kiểng Sinh Thái + Khay Mây Tre Đan
 * - Khu 2 (Công Viên Xanh & Làng Hoa): Lọ Hoa Thủy Tinh + Đèn Bão Công Viên
 * - Khu 3 (Không Gian Xanh Á Đông & Trà Đạo): Tách Trà Sứ + Tượng Rồng Ngọc Cửu Long
 *
 * Ảnh avatar là ảnh render chính thức từ chính file .glb (100% khớp hình 3D & AR).
 * Bỏ trống `usdz` để `<model-viewer>` tự xuất chuẩn `.usdz` từ chính `.glb` trên iOS Quick Look.
 */
export const PRODUCTS: ProductItem[] = [
  // ================= KHU 1: VƯỜN XANH NÔNG NGHIỆP (2 SẢN PHẨM) =================
  {
    slug: "chau-cay-kieng-sinh-thai-phong-dien",
    name: "Chậu Cây Kiểng Sinh Thái Miệt Vườn Phong Điền",
    category: "agri",
    categoryLabel: "Khu 1 · Vườn xanh nông nghiệp",
    categoryColor: "var(--orn)",
    origin: "Huyện Phong Điền, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Khu 1 · Vườn ươm VietGAP",
    image: "/images/prod-cay-kieng.webp",
    summary:
      "Chậu cây kiểng lá xanh trồng trong nhà lưới sinh thái Phong Điền, tái hiện chân thực từng gân lá mỏng xuyên sáng dưới ánh nắng tự nhiên.",
    story:
      "Được ươm trồng trực tiếp tại Khu 1 — Vườn Xanh Nông Nghiệp bằng giá thể xơ dừa hữu cơ và hệ thống tưới tiết kiệm nước. Cây kiểng lá sinh thái có khả năng thanh lọc không khí trong nhà, dễ chăm sóc và đi kèm chậu đất nung mộc mạc mang đậm hơi thở miệt vườn Cần Thơ.",
    ttsScript:
      "Chào mừng bạn đến với sản phẩm thuộc Khu 1 Vườn Xanh Nông Nghiệp: Chậu Cây Kiểng Sinh Thái Miệt Vườn Phong Điền. Cây được ươm trồng trong nhà lưới hữu cơ bằng giá thể xơ dừa sạch, nổi bật với tán lá xanh mướt có hiệu ứng xuyên sáng tự nhiên. Bạn hãy bấm Xem 3D hoặc Xem AR để đặt thử chậu cây xanh lên bàn làm việc của mình.",
    producer: "Vườn Ươm Sinh Thái Phong Điền",
    moq: "30 chậu / đơn hàng cảnh quan",
    certification: "VietGAP · Giá thể hữu cơ 100%",
    traceabilityCode: "CTGE-2027-K1-01",
    traceabilitySteps: [
      { step: "Nhân giống sạch", detail: "Tuyển chọn cây giống khỏe mạnh tại Khu 1 nhà lưới Phong Điền" },
      { step: "Giá thể hữu cơ", detail: "Sử dụng mụn dừa và phân trùn quế bản địa ĐBSCL" },
      { step: "Chăm sóc nhà lưới", detail: "Tưới nhỏ giọt tự động, giảm 40% lượng nước tiêu thụ" },
      { step: "Trưng bày trực quan 3D", detail: "Tái hiện chân thực gân lá xuyên sáng dưới ánh nắng tự nhiên" },
    ],
    glb: `${KHRONOS_CDN}/DiffuseTransmissionPlant/glTF-Binary/DiffuseTransmissionPlant.glb`,
    glbInfo: {
      triangles: "Độ nét cao",
      dimensions: "Rộng 28 cm × Cao 42 cm",
      format: "Điện thoại & Máy tính",
    },
  },
  {
    slug: "khay-may-tre-dan-nong-san-xanh",
    name: "Khay Mây Tre Đan Thủ Công Nông Sản Xanh",
    category: "agri",
    categoryLabel: "Khu 1 · Vườn xanh nông nghiệp",
    categoryColor: "var(--orn)",
    origin: "Huyện Phong Điền & Bình Thủy, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Khu 1 · Bao bì Xanh OCOP",
    image: "/images/prod-may-tre.webp",
    summary:
      "Vật phẩm mây tre đan thủ công phủ dầu bóng tự nhiên dùng trưng bày và thu hoạch trái cây sạch tại Khu 1, thay thế hoàn toàn khay nhựa dùng một lần.",
    story:
      "Gắn liền với khu nhà lưới nông nghiệp xanh, từng nan mây tre được nghệ nhân Cần Thơ chuốt mịn, đan mắt đều tay và phủ lớp dầu thực vật chống ẩm mốc tự nhiên. Sản phẩm vừa bền chắc khi đựng nông sản miệt vườn, vừa đạt thẩm mỹ cao cho các giỏ quà OCOP xuất khẩu.",
    ttsScript:
      "Đây là Khay Mây Tre Đan Thủ Công Nông Sản Xanh, sản phẩm thứ hai thuộc Khu 1 Vườn Xanh Nông Nghiệp. Được đan hoàn toàn bằng tay từ nan mây tre tự nhiên phủ dầu bảo vệ sinh thái, khay giúp thay thế đồ nhựa trong thu hoạch và trưng bày trái cây miệt vườn Cần Thơ. Mời bạn xoay mô hình 3D để quan sát kỹ từng đường đan sắc nét.",
    producer: "HTX Mây Tre Đan Sinh Thái Tây Đô",
    moq: "100 sản phẩm / đơn hàng đóng gói OCOP",
    certification: "OCOP 4 Sao · Không nhựa 100%",
    traceabilityCode: "CTGE-2027-K1-02",
    traceabilitySteps: [
      { step: "Nguyên liệu mây tre", detail: "Thu hoạch tre mây tái tạo bền vững vùng Tây Nam Bộ" },
      { step: "Đan thủ công", detail: "Nghệ nhân đan mắt cáo chắc chắn, chịu lực tốt" },
      { step: "Phủ dầu sinh thái", detail: "Chống ẩm mốc tự nhiên, an toàn tiếp xúc thực phẩm" },
      { step: "Trưng bày trực quan 3D", detail: "Quan sát rõ từng đường đan mây tre theo đúng kích thước thực" },
    ],
    glb: `${KHRONOS_CDN}/ClearcoatWicker/glTF-Binary/ClearcoatWicker.glb`,
    glbInfo: {
      triangles: "Độ nét cao",
      dimensions: "Đường kính 32 cm × Cao 14 cm",
      format: "Điện thoại & Máy tính",
    },
  },

  // ================= KHU 2: CÔNG VIÊN XANH & LÀNG HOA (2 SẢN PHẨM) =================
  {
    slug: "lo-hoa-nghe-thuat-lang-hoa-mien-tay",
    name: "Lọ Hoa Thủy Tinh Nghệ Thuật Làng Hoa Miền Tây",
    category: "eco",
    categoryLabel: "Khu 2 · Công viên & Làng hoa",
    categoryColor: "var(--forest)",
    origin: "Quận Bình Thủy, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Khu 2 · Thủ công Xanh",
    image: "/images/prod-lo-hoa.webp",
    summary:
      "Lọ hoa thủy tinh tái chế trong suốt cắm cành hoa tươi cắt từ Khu 2 — Công Viên Xanh & Làng Hoa, tôn vinh vẻ đẹp thanh khiết của hoa kiểng miền Tây.",
    story:
      "Lấy cảm hứng từ những thảm hoa rực rỡ tại Khu 2 Công Viên Xanh, chiếc lọ thủy tinh cầm tay được thổi từ phôi thủy tinh tái chế độ trong suốt cao. Khi mở 3D hoặc đặt AR lên bàn trà, bạn sẽ thấy rõ hiệu ứng khúc xạ ánh sáng tự nhiên qua lớp kính và sắc hoa tươi.",
    ttsScript:
      "Xin giới thiệu sản phẩm thuộc Khu 2 Công Viên Xanh và Làng Hoa: Lọ Hoa Thủy Tinh Nghệ Thuật Làng Hoa Miền Tây. Bình được thổi từ thủy tinh tái chế trong suốt, nâng niu vẻ đẹp tự nhiên của hoa kiểng Cần Thơ. Bạn có thể mở Xem 3D hoặc đặt thử ngay lên bàn làm việc qua tính năng Xem AR.",
    producer: "HTX Sinh vật cảnh & Thủ công Xanh Cần Thơ",
    moq: "40 sản phẩm / đơn hàng trang trí",
    certification: "Sản phẩm Xanh Thân thiện Môi trường",
    traceabilityCode: "CTGE-2027-K2-01",
    traceabilitySteps: [
      { step: "Thủy tinh tái chế", detail: "Tinh luyện phôi thủy tinh sạch đạt độ trong quang học" },
      { step: "Thổi tạo dáng", detail: "Tạo hình nhỏ gọn cầm vừa tay, dễ bài trí bàn trà" },
      { step: "Tuyển hoa Khu 2", detail: "Kết hợp cành hoa tươi từ các thảm hoa sinh thái Cần Thơ" },
      { step: "Trưng bày trực quan 3D", detail: "Tái hiện ánh sáng xuyên qua thủy tinh trong suốt chân thực" },
    ],
    glb: `${KHRONOS_CDN}/GlassVaseFlowers/glTF-Binary/GlassVaseFlowers.glb`,
    glbInfo: {
      triangles: "Độ nét cao",
      dimensions: "Đường kính 16 cm × Cao 28 cm",
      format: "Điện thoại & Máy tính",
    },
  },
  {
    slug: "den-bao-thuong-ho-cai-rang",
    name: "Đèn Bão Thương Hồ & Lối Đi Công Viên Xanh",
    category: "heritage",
    categoryLabel: "Khu 2 · Công viên & Làng hoa",
    categoryColor: "var(--agri)",
    origin: "Quận Cái Răng, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Khu 2 · Di sản Tây Đô",
    image: "/images/prod-den-bao.webp",
    summary:
      "Chiếc đèn bão cầm tay bằng kim loại và bầu kính chắn gió — vừa là điểm nhấn chiếu sáng lối dạo Khu 2 về chiều, vừa là biểu tượng di sản thương hồ sông Cần Thơ.",
    story:
      "Gắn bó hơn một thế kỷ với những chuyến ghe bầu họp chợ lúc 4 giờ sáng trên sông Cần Thơ và nay được ứng dụng làm đèn trang trí lối đi sinh thái tại Khu 2 Công Viên Xanh. Kết cấu khung kim loại chắc chắn và bầu thủy tinh trong suốt được số hóa 3D sắc nét tới từng chi tiết ốc vặn và bề mặt xước kim loại.",
    ttsScript:
      "Đây là Đèn Bão Thương Hồ và Lối Đi Công Viên Xanh, sản phẩm thứ hai thuộc Khu 2. Chiếc đèn cầm tay mang vẻ đẹp cổ điển của miền sông nước Cái Răng, đồng thời là điểm nhấn ánh sáng ấm áp dọc lối dạo công viên xanh về chiều. Mời bạn xoay mô hình 3D hoặc bấm Xem AR để đặt thử chiếc đèn ngoài đời thực.",
    producer: "Làng nghề Cơ khí & Quà tặng Di sản Cái Răng",
    moq: "30 sản phẩm / bộ quà tặng lưu niệm",
    certification: "Sản phẩm Du lịch Tiêu biểu Cần Thơ",
    traceabilityCode: "CTGE-2027-K2-02",
    traceabilitySteps: [
      { step: "Tư liệu di sản", detail: "Phục dựng theo mẫu đèn bão truyền thống sông Cần Thơ" },
      { step: "Chế tác kim loại", detail: "Gia công khung kim loại chống gỉ và bầu kính chịu nhiệt" },
      { step: "Ứng dụng cảnh quan", detail: "Bố trí chiếu sáng nghệ thuật dọc lối đi Khu 2 Công Viên Xanh" },
      { step: "Trưng bày thực tế AR", detail: "Quan sát đúng kích thước thật trên cả điện thoại Android và iPhone" },
    ],
    glb: `${KHRONOS_CDN}/AnisotropyBarnLamp/glTF-Binary/AnisotropyBarnLamp.glb`,
    glbInfo: {
      triangles: "Độ nét cao",
      dimensions: "Rộng 18 cm × Cao 32 cm",
      format: "Điện thoại & Máy tính",
    },
  },

  // ================= KHU 3: KHÔNG GIAN XANH Á ĐÔNG & TRÀ ĐẠO (2 SẢN PHẨM) =================
  {
    slug: "tach-tra-su-miet-vuon-tay-do",
    name: "Tách Trà Sứ Thủ Công Miệt Vườn Tây Đô",
    category: "craft",
    categoryLabel: "Khu 3 · Trà đạo & Mỹ nghệ",
    categoryColor: "var(--craft)",
    origin: "Quận Ninh Kiều & Bình Thủy, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Khu 3 · OCOP 4★",
    image: "/images/prod-tach-tra.webp",
    summary:
      "Bộ tách trà sứ trắng ngọc kèm đĩa lót cầm tay tinh tế dùng tại nhà thủy tạ Khu 3, tôn vinh văn hóa thưởng trà sen và trà mãng cầu hiếu khách của người Tây Đô.",
    story:
      "Giữa không gian mặt hồ điều hòa và mái gỗ nhà thủy tạ tại Khu 3, chén trà ấm là lời chào mộc mạc nhất dành cho du khách phương xa. Tách trà được tạo dáng thanh mảnh, lớp men sứ bán trong mờ giúp giữ nhiệt lâu và bắt sáng dịu nhẹ, dễ dàng xoay ngắm từng họa tiết hoa văn tinh xảo ở góc nhìn 3D.",
    ttsScript:
      "Chào mừng bạn đến với sản phẩm thuộc Khu 3 Không Gian Xanh và Trà Đạo: Tách Trà Sứ Thủ Công Miệt Vườn Tây Đô. Chiếc tách sứ trắng ngọc kèm đĩa lót có thiết kế nhỏ gọn cầm vừa tay, thường dùng thưởng thức trà sen và trà mãng cầu bên hồ thủy tạ Cần Thơ. Hãy mở Xem 3D hoặc Xem AR để chiêm ngưỡng lớp men sứ tinh tế.",
    producer: "Xưởng Gốm Sứ Nghệ thuật Bình Thủy",
    moq: "50 bộ / đơn hàng doanh nghiệp",
    certification: "OCOP 4 Sao · An toàn thực phẩm",
    traceabilityCode: "CTGE-2027-K3-01",
    traceabilitySteps: [
      { step: "Đất cao lanh sạch", detail: "Nguyên liệu đất lọc mịn không chì, an toàn sức khỏe" },
      { step: "Tráng men trắng ngọc", detail: "Lớp men bán trong mờ giữ nhiệt tốt khi pha trà" },
      { step: "Nung lò gas sạch", detail: "Nung ở 1.260°C giảm khí thải, bền chắc theo thời gian" },
      { step: "Trưng bày tại Khu 3", detail: "Kết nối trực tiếp với không gian 360° nhà thủy tạ trà đạo" },
    ],
    glb: `${KHRONOS_CDN}/DiffuseTransmissionTeacup/glTF-Binary/DiffuseTransmissionTeacup.glb`,
    glbInfo: {
      triangles: "Độ nét cao",
      dimensions: "Đường kính 14 cm × Cao 9 cm",
      format: "Điện thoại & Máy tính",
    },
  },
  {
    slug: "tuong-rong-ngoc-my-nghe-cuu-long",
    name: "Tượng Rồng Ngọc Mỹ Nghệ Chín Rồng (Cửu Long)",
    category: "heritage",
    categoryLabel: "Khu 3 · Trà đạo & Mỹ nghệ",
    categoryColor: "var(--craft)",
    origin: "Quận Ninh Kiều, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Khu 3 · Quà tặng OCOP 5★",
    image: "/images/prod-tuong-rong.webp",
    summary:
      "Tác phẩm điêu khắc tượng Rồng sắc ngọc lục bảo cầm tay trưng bày tại Khu 3, biểu tượng cho vùng đất Chín Rồng trù phú và khát vọng vươn xanh của ĐBSCL.",
    story:
      "Đặt trang trọng tại không gian mỹ nghệ Á Đông của Khu 3, tượng Rồng ngọc lục bảo gợi nhắc chín nhánh sông Cửu Long mang phù sa bồi đắp cho Tây Đô trù phú. Từng lớp vảy rồng và hiệu ứng xuyên sáng ngọc được tái hiện sắc nét trong mô hình 3D để khách tham quan xoay ngắm ở mọi góc độ.",
    ttsScript:
      "Đây là Tượng Rồng Ngọc Mỹ Nghệ Chín Rồng, tác phẩm điêu khắc cao cấp thuộc Khu 3 Không Gian Xanh Á Đông và Mỹ Nghệ Cần Thơ. Mang sắc ngọc lục bảo xuyên sáng tinh xảo, tượng là biểu tượng của chín nhánh sông Cửu Long trù phú. Mời bạn xoay mô hình 3D hoặc trải nghiệm Xem AR ngay trong lòng bàn tay.",
    producer: "Hội Nghệ nhân Mỹ nghệ Tây Đô",
    moq: "10 tác phẩm / quà tặng ngoại giao",
    certification: "OCOP 5 Sao · Tác phẩm Mỹ nghệ Tiêu biểu",
    traceabilityCode: "CTGE-2027-K3-02",
    traceabilitySteps: [
      { step: "Ý tưởng Chín Rồng", detail: "Lấy cảm hứng từ 9 nhánh sông Cửu Long miền Tây Nam Bộ" },
      { step: "Điêu khắc tỉ mỉ", detail: "Chạm trổ chi tiết từng vảy rồng và đánh bóng sắc ngọc xanh" },
      { step: "Trưng bày Khu 3", detail: "Tác phẩm điểm nhấn tại nhà thủy tạ không gian xanh Á Đông" },
      { step: "Trưng bày trực quan 3D", detail: "Tái hiện sắc ngọc xuyên sáng sống động trên điện thoại và máy tính" },
    ],
    glb: `${KHRONOS_CDN}/DragonAttenuation/glTF-Binary/DragonAttenuation.glb`,
    glbInfo: {
      triangles: "Độ nét cao",
      dimensions: "Dài 24 cm × Cao 16 cm × Rộng 11 cm",
      format: "Điện thoại & Máy tính",
    },
  },

  // ================= 2 SẢN PHẨM MỚI HOÀN THIỆN BỘ 8 MẪU 3D =================
  {
    slug: "dia-mut-nong-san-ngoc-trai",
    name: "Đĩa Mứt & Nông Sản Ống Ánh Ngọc Trai Tây Đô",
    category: "craft",
    categoryLabel: "Khu 3 · Trà đạo & Mỹ nghệ",
    categoryColor: "var(--craft)",
    origin: "Quận Ninh Kiều, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Khu 4 · Thủ công Mỹ nghệ",
    image: "/images/prod-dia-ngoc-trai.webp",
    summary:
      "Bộ đĩa đồng mạ thủ công kèm nắp vòm thủy tinh ánh xà cừ ngũ sắc dùng bài trí trái cây và mứt đặc sản miệt vườn trong không gian thưởng trà.",
    story:
      "Kết hợp tinh tế giữa đĩa kim loại chế tác thủ công và nắp thủy tinh ánh xà cừ bảo quản hương vị trái cây, ô-liu và mứt đặc sản miệt vườn. Khi xoay mô hình 3D hoặc đặt thử ngoài thực tế qua AR, lớp vòm kính phản xạ ánh sáng đổi sắc cực kỳ sống động.",
    ttsScript:
      "Chào mừng bạn đến với sản phẩm Đĩa Mứt và Nông Sản Ống Ánh Ngọc Trai Tây Đô. Bộ sản phẩm gồm đĩa đồng thủ công cùng nắp vòm thủy tinh ánh xà cừ sang trọng, dùng bài trí mứt và nông sản đặc sản trong không gian thưởng trà xanh. Hãy bấm Xem 3D hoặc Xem AR để chiêm ngưỡng hiệu ứng ánh ngũ sắc tinh tế trên từng góc xoay.",
    producer: "Xưởng Thủ công Mỹ nghệ & Quà tặng Tây Đô",
    moq: "25 bộ / đơn hàng nhà hàng & quà tặng",
    certification: "OCOP 4 Sao · Thủ công Cao cấp",
    traceabilityCode: "CTGE-2027-K4-01",
    traceabilitySteps: [
      { step: "Chế tác đĩa đồng", detail: "Rèn và đánh bóng bề mặt ánh vàng ấm cổ điển" },
      { step: "Thổi vòm kính xà cừ", detail: "Tạo hiệu ứng phản quang ngũ sắc bảo vệ thực phẩm sạch" },
      { step: "Tuyển chọn đặc sản", detail: "Bài trí trái cây và mứt miệt vườn đạt chuẩn an toàn" },
      { step: "Trưng bày trực quan 3D", detail: "Tái hiện ánh xà cừ đổi sắc mượt mà trên điện thoại và máy tính" },
    ],
    glb: `${KHRONOS_CDN}/IridescentDishWithOlives/glTF-Binary/IridescentDishWithOlives.glb`,
    glbInfo: {
      triangles: "Độ nét cao",
      dimensions: "Đường kính 28 cm × Cao 22 cm",
      format: "Điện thoại & Máy tính",
    },
  },
  {
    slug: "ghe-thu-gian-noi-that-xanh",
    name: "Ghế Thư Giãn Gỗ Tự Nhiên & Vải Nhung Sinh Thái",
    category: "eco",
    categoryLabel: "Khu 2 · Công viên & Làng hoa",
    categoryColor: "var(--forest)",
    origin: "Quận Cái Răng, TP. Cần Thơ",
    verified: true,
    verifiedLabel: "Khu 3 · Nội thất Xanh",
    image: "/images/prod-ghe-thu-gian.webp",
    summary:
      "Mẫu ghế thư giãn khung gỗ tự nhiên kết hợp đệm vải nhung sinh thái mềm mịn, thiết kế tối giản dành cho không gian nghỉ dưỡng xanh và phòng trà.",
    story:
      "Sản phẩm nội thất sinh thái sử dụng gỗ rừng trồng đạt chuẩn bền vững kết hợp bề mặt vải nhung mềm mại, bắt sáng dịu nhẹ với gam màu đất nung ấm áp. Nhờ công nghệ thực tế tăng cường (AR), khách tham quan có thể đặt thử chiếc ghế đúng kích thước thật ngay vào phòng khách hoặc hiên nhà.",
    ttsScript:
      "Xin giới thiệu Ghế Thư Giãn Gỗ Tự Nhiên và Vải Nhung Sinh Thái thuộc không gian nghỉ dưỡng xanh của CANTHO GREEN EXPO 2027. Chiếc ghế kết hợp khung gỗ rừng trồng bền vững cùng đệm vải nhung màu đất nung êm ái. Hãy mở Xem AR trên điện thoại để đặt thử chiếc ghế đúng tỷ lệ thực tế vào không gian nhà mình.",
    producer: "Xưởng Nội thất Gỗ Sinh Thái Miền Tây",
    moq: "10 sản phẩm / đơn hàng dự án nghỉ dưỡng",
    certification: "Gỗ bền vững FSC · Vải sinh thái",
    traceabilityCode: "CTGE-2027-K3-03",
    traceabilitySteps: [
      { step: "Gỗ rừng trồng FSC", detail: "Gia công khung chân gỗ tự nhiên chắc chắn, xử lý chống ẩm" },
      { step: "Đệm vải nhung xanh", detail: "Vải sợi tái chế mềm mịn, thân thiện làn da và môi trường" },
      { step: "Thiết kế công thái học", detail: "Tựa lưng uốn cong nhẹ tối ưu cho không gian nghỉ dưỡng" },
      { step: "Đặt thử ngoài thực tế", detail: "Hỗ trợ đặt thử đúng kích thước thật vào không gian sống qua AR" },
    ],
    glb: `${KHRONOS_CDN}/SheenChair/glTF-Binary/SheenChair.glb`,
    glbInfo: {
      triangles: "Độ nét cao",
      dimensions: "Rộng 78 cm × Sâu 72 cm × Cao 68 cm",
      format: "Điện thoại & Máy tính",
    },
  },
];

export function getProductBySlug(slug: string): ProductItem | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}
