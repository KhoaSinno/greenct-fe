export interface TourHotspotStep {
  index: number;
  title: string;
  detail: string;
  /** Hash node tương ứng trong tour 360° (vd: #node1, #node2) */
  nodeHash: string;
}

export interface TourStoryBlock {
  heading: string;
  body: string;
}

export interface TourMetric {
  value: string;
  label: string;
}

export interface TourScene {
  id: string;
  number: string;
  title: string;
  tagline: string;
  location: string;
  zone: string;
  zoneColor: string;
  thumbnail: string;
  /** Hash hoặc URL truyền vào iframe 360° (khi có src local, đổi sang /tour360/index.html#node1) */
  tourUrl: string;
  description: string;
  intro: string;
  storyLead: string;
  storyBlocks: TourStoryBlock[];
  steps: TourHotspotStep[];
  metrics: TourMetric[];
  ttsScript: string;
  ttsAudioUrl?: string;
  relatedProductSlugs: string[];
}

export const SITE_CONFIG = {
  brandName: "CANTHO GREEN EXPO 2027",
  shortName: "CANTHO EXPO",
  eyebrow: "CANTHO GREEN EXPO 2027 · Thành phố Cần Thơ · Triển lãm Số 3D / AR / 360°",
  heroTitle: "CANTHO GREEN EXPO 2027",
  heroSubtitle:
    "Không gian triển lãm số Tây Đô — Trải nghiệm Cần Thơ qua Tour 360° chân thực và khám phá bộ sưu tập sản phẩm đặc trưng qua mô hình 3D, thực tế tăng cường AR cùng thuyết minh âm thanh AI.",
  eventDates: "19/03 – 26/09/2027",
  venue: "Trung tâm Xúc tiến Đầu tư – Thương mại & Hội chợ Triển lãm Cần Thơ",
  hours: "08:30 – 21:00 hằng ngày (Mở cửa trực tuyến 24/7)",
  organizer: "Ban Tổ chức CANTHO GREEN EXPO 2027 · Phiên bản Demo Tĩnh",
  hashtag: "#CanThoGreenExpo2027 #TayDoXanh #3DAR360",

  /**
   * HƯỚNG DẪN TÍCH HỢP TOUR 360° LOCAL:
   * Khi bạn có thư mục xuất từ Pano2VR / krpano / 3DVista:
   * 1. Copy toàn bộ thư mục vào `public/tour360/` (chứa `index.html`, `pano.xml`, `tiles/`, ...)
   * 2. Đổi `defaultTour360Url` thành `"/tour360/index.html"` và các `tourUrl` bên dưới thành `"/tour360/index.html#node1"`...
   */
  defaultTour360Url: "https://vtour.cloud/0cdw87ml/stve3ty6/",
};

export const HOME_STATS = [
  {
    id: "models",
    value: "3D · AR",
    label: "Hỗ trợ Android & iOS",
    sub: "GLB + USDZ chuẩn thực tế",
    kind: "ring" as const,
    percent: 96,
  },
  {
    id: "tour360",
    value: "360° HD",
    label: "Tour tham quan đa điểm",
    sub: "Tương thích Pano2VR / WebXR",
    kind: "bar" as const,
    percent: 90,
  },
  {
    id: "tts",
    value: "Edge TTS",
    label: "Thuyết minh AI tiếng Việt",
    sub: "Giọng đọc tự nhiên theo sản phẩm",
    kind: "bars" as const,
    bars: [42, 68, 95, 76, 88],
  },
  {
    id: "ocop",
    value: "4+ Mẫu",
    label: "Sản phẩm trưng bày 3D",
    sub: "Thủ công · OCOP · Di sản Cần Thơ",
    kind: "ring" as const,
    percent: 84,
  },
];

export const TOUR_360_SCENES: TourScene[] = [
  {
    id: "cho-noi-cai-rang",
    number: "01",
    title: "Chợ Nổi Cái Răng bình minh",
    tagline: "Nhịp sống thương hồ trăm năm trên dòng sông Cần Thơ",
    location: "Quận Cái Răng, TP. Cần Thơ",
    zone: "Di sản sông nước",
    zoneColor: "var(--agri)",
    thumbnail: "/images/tour-cantho-360.jpg",
    tourUrl: "https://vtour.cloud/0cdw87ml/stve3ty6/#node1",
    description:
      "Góc nhìn toàn cảnh 360° nhịp sống thương hồ trên sông Cần Thơ với những ghe bầu chở đầy nông sản đặc trưng miền Tây.",
    intro:
      "Chợ Nổi Cái Răng là Di sản văn hóa phi vật thể quốc gia, nơi lưu giữ trọn vẹn tinh hoa giao thương sông nước vùng Đồng bằng sông Cửu Long. Thông qua công nghệ ảnh toàn cảnh 360° đa phân giải, du khách có thể tự do xoay nhìn toàn cảnh bình minh trên sông, quan sát những cây 'bẹo' treo nông sản độc đáo và kết nối trực tiếp với các mô hình 3D di sản.",
    storyLead:
      "Từ 4 giờ sáng mỗi ngày, hàng trăm ghe bầu hội tụ tạo nên một đô thị thương mại nổi sống động, thân thiện thiên nhiên và đậm đà nghĩa tình Tây Đô.",
    storyBlocks: [
      {
        heading: "Bối cảnh & ý tưởng bảo tồn số",
        body: "Hình thành từ đầu thế kỷ 20 tại ngã ba sông Cần Thơ, Chợ Nổi Cái Răng không chỉ là đầu mối nông sản mà còn là không gian văn hóa độc bản. Dự án số hóa 360° ghi lại chân thực khung cảnh bình minh, âm thanh sông nước và kết cấu ghe bầu để quảng bá rộng rãi tới bạn bè quốc tế tại CANTHO GREEN EXPO 2027.",
      },
      {
        heading: "Cách thức trải nghiệm 360° tương tác",
        body: "Khách tham quan có thể kéo thả để xoay tự do 360 độ, phóng to quan sát từng chi tiết trên ghe trái cây, di chuyển qua các điểm nhìn trên mặt sông và kết hợp xem mô hình ghe bầu 3D/AR ở tỷ lệ thực.",
      },
      {
        heading: "Giá trị du lịch xanh bền vững",
        body: "Kết hợp du lịch sinh thái không rác thải nhựa trên sông cùng nền tảng triển lãm số giúp lan tỏa ý thức bảo vệ dòng sông Hậu và nâng cao giá trị kinh tế cho bà con thương hồ.",
      },
    ],
    steps: [
      {
        index: 1,
        title: "Cây 'bẹo' treo nông sản",
        detail: "Nghệ thuật quảng bá độc đáo không cần biển hiệu: ghe bán trái cây gì sẽ treo sản vật đó lên sào tre trước mũi ghe.",
        nodeHash: "#node1",
      },
      {
        index: 2,
        title: "Ghe bầu & xuồng ba lá",
        detail: "Phương tiện giao thông thủy truyền thống chế tác từ gỗ vườn Nam Bộ, thích ứng linh hoạt với con nước lớn ròng.",
        nodeHash: "#node2",
      },
      {
        index: 3,
        title: "Chuỗi nông sản miệt vườn",
        detail: "Kết nối trực tiếp trái cây tươi Phong Điền, gạo sạch Cờ Đỏ và đặc sản OCOP từ nhà vườn đến người tiêu dùng.",
        nodeHash: "#node3",
      },
    ],
    metrics: [
      { value: "100+ năm", label: "Lịch sử hình thành văn hóa thương hồ" },
      { value: "360° HD", label: "Ảnh toàn cảnh đa điểm tương tác" },
      { value: "Di sản QG", label: "Văn hóa phi vật thể cấp Quốc gia" },
    ],
    ttsScript:
      "Chào mừng bạn đến với điểm chạm 360 độ Chợ Nổi Cái Răng bình minh tại CANTHO GREEN EXPO 2027. Đây là di sản văn hóa phi vật thể quốc gia của thành phố Cần Thơ, nơi tái hiện trọn vẹn nhịp sống thương hồ với hàng trăm ghe bầu và cây bẹo treo đầy nông sản miệt vườn. Bạn có thể kéo xoay khung hình 360 độ phía trên hoặc chọn các sản phẩm 3D di sản ngay bên dưới.",
    relatedProductSlugs: [
      "den-bao-thuong-ho-cai-rang",
      "tach-tra-su-miet-vuon-tay-do",
      "tuong-rong-ngoc-my-nghe-cuu-long",
    ],
  },
  {
    id: "nha-trien-lam-xanh",
    number: "02",
    title: "Nhà Triển lãm Xanh Tây Đô",
    tagline: "Kiến trúc tre gỗ sinh thái hòa quyện cùng mặt nước Cần Thơ",
    location: "Quận Ninh Kiều, TP. Cần Thơ",
    zone: "Kiến trúc sinh thái",
    zoneColor: "var(--forest)",
    thumbnail: "/images/hero-cantho-pavilion.jpg",
    tourUrl: "https://vtour.cloud/0cdw87ml/stve3ty6/#node2",
    description:
      "Không gian kiến trúc tre gỗ kết hợp mặt nước sinh thái, nơi quy tụ các gian hàng 3D và trải nghiệm tương tác xanh.",
    intro:
      "Lấy cảm hứng từ hình dáng cánh sen và mái ghe miền Tây, Nhà Triển lãm Xanh Tây Đô là trung tâm kết nối của CANTHO GREEN EXPO 2027. Công trình sử dụng vật liệu tre tầm vông địa phương, thông gió tự nhiên và mặt nước điều hòa vi khí hậu.",
    storyLead:
      "Một không gian triển lãm mở, nơi kiến trúc bản địa gặp gỡ công nghệ trưng bày 3D, AR và 360° hiện đại.",
    storyBlocks: [
      {
        heading: "Bối cảnh & ý tưởng kiến trúc",
        body: "Công trình hướng tới mục tiêu giảm phát thải carbon tối đa bằng kết cấu tre đan mô-đun có thể tháo lắp và tái sử dụng sau kỳ triển lãm, đồng thời tạo điểm nhấn thị giác đậm bản sắc Nam Bộ.",
      },
      {
        heading: "Không gian trưng bày đa giác quan",
        body: "Bên trong nhà triển lãm chia thành 4 phân khu trải nghiệm: Di sản sông nước, Nông nghiệp xanh, Thủ công mỹ nghệ và Không gian tương tác AR/3D dành cho khách tham quan trực tiếp lẫn trực tuyến.",
      },
      {
        heading: "Giá trị kết nối toàn cầu",
        body: "Khách quốc tế dù ở bất kỳ đâu vẫn có thể bước vào tham quan từng gian hàng qua tour 360° và đặt thử hiện vật AR ngay trên điện thoại cá nhân.",
      },
    ],
    steps: [
      {
        index: 1,
        title: "Mái vòm tre tầm vông",
        detail: "Kết cấu đan mắt cáo giúp lọc ánh nắng tự nhiên, giảm nhiệt độ bên trong nhà triển lãm từ 4 đến 6 độ C.",
        nodeHash: "#node2",
      },
      {
        index: 2,
        title: "Khu trình diễn 3D & AR",
        detail: "Trạm tương tác cho phép khách quét mã QR để chiêm ngưỡng sản phẩm Cần Thơ dưới dạng mô hình 3D tỷ lệ thực.",
        nodeHash: "#node3",
      },
      {
        index: 3,
        title: "Kênh nước điều hòa sinh thái",
        detail: "Hồ cảnh quan kết hợp cây thủy sinh bản địa tạo hệ vi khí hậu mát mẻ và tái hiện hình ảnh sông nước Tây Đô.",
        nodeHash: "#node4",
      },
    ],
    metrics: [
      { value: "100%", label: "Vật liệu tre gỗ thân thiện môi trường" },
      { value: "4 Khu", label: "Không gian trưng bày số chuyên đề" },
      { value: "24/7", label: "Mở cửa tham quan trực tuyến toàn cầu" },
    ],
    ttsScript:
      "Chào mừng bạn tham quan Nhà Triển lãm Xanh Tây Đô tại quận Ninh Kiều, thành phố Cần Thơ. Công trình mang cảm hứng cánh sen và mái ghe sông nước với kết cấu tre đan sinh thái thông gió tự nhiên. Mời bạn xoay tự do góc nhìn 360 độ để khám phá không gian kiến trúc xanh và các sản phẩm trưng bày 3D nổi bật.",
    relatedProductSlugs: [
      "tuong-rong-ngoc-my-nghe-cuu-long",
      "lo-hoa-nghe-thuat-lang-hoa-mien-tay",
      "den-bao-thuong-ho-cai-rang",
    ],
  },
  {
    id: "vuon-sinh-thai-phong-dien",
    number: "03",
    title: "Miệt vườn sinh thái Phong Điền",
    tagline: "Vành đai xanh nông nghiệp hữu cơ và du lịch miệt vườn Cần Thơ",
    location: "Huyện Phong Điền, TP. Cần Thơ",
    zone: "Nông nghiệp xanh",
    zoneColor: "var(--orn)",
    thumbnail: "/images/tour-cantho-360.jpg",
    tourUrl: "https://vtour.cloud/0cdw87ml/stve3ty6/#node3",
    description:
      "Trải nghiệm không gian vườn cây ăn trái hữu cơ, du lịch sinh thái bền vững và mô hình canh tác giảm phát thải.",
    intro:
      "Được mệnh danh là lá phổi xanh của thành phố Cần Thơ, huyện Phong Điền nổi tiếng với hệ thống kênh rạch rợp bóng cây ăn trái như dâu Hạ Châu, mãng cầu, sầu riêng và ca cao hữu cơ. Tour 360° đưa bạn dạo bước giữa những tán vườn mát lành và tìm hiểu quy trình canh tác đạt chuẩn VietGAP.",
    storyLead:
      "Nông nghiệp sinh thái gắn với du lịch cộng đồng — nơi mỗi trái ngọt đều minh bạch nguồn gốc từ gốc cây đến bàn ăn.",
    storyBlocks: [
      {
        heading: "Bối cảnh & lợi thế tự nhiên",
        body: "Hệ thống đất phù sa ngọt bồi đắp quanh năm tạo điều kiện lý tưởng cho hàng nghìn hecta vườn cây ăn trái đặc sản. Các hợp tác xã tại Phong Điền tiên phong chuyển đổi sang phân bón hữu cơ và tưới tiết kiệm nước.",
      },
      {
        heading: "Số hóa nhật ký nông sản",
        body: "Mỗi sản phẩm OCOP từ Phong Điền đều gắn mã QR truy xuất nguồn gốc, cho phép người mua xem toàn cảnh 360° chính khu vườn canh tác và quy trình chế biến sạch.",
      },
      {
        heading: "Hiệu quả kinh tế & môi trường",
        body: "Mô hình kết hợp vườn sinh thái và chế biến sâu (trà mãng cầu, mật ong hoa nhãn, trái cây sấy lạnh) giúp nâng cao thu nhập bền vững cho nhà vườn.",
      },
    ],
    steps: [
      {
        index: 1,
        title: "Canh tác hữu cơ VietGAP",
        detail: "Hạn chế tối đa hóa chất, sử dụng thiên địch và phân ủ vi sinh bảo vệ hệ sinh thái đất vườn.",
        nodeHash: "#node3",
      },
      {
        index: 2,
        title: "Chế biến sâu nông sản OCOP",
        detail: "Công nghệ sấy lạnh giữ trọn hương vị tự nhiên cho trà mãng cầu và đặc sản trái cây Phong Điền.",
        nodeHash: "#node4",
      },
      {
        index: 3,
        title: "Du lịch trải nghiệm không rác nhựa",
        detail: "Sử dụng bao bì lá chuối, giấy kraft và giỏ tre đan trong mọi hoạt động đón khách tham quan miệt vườn.",
        nodeHash: "#node1",
      },
    ],
    metrics: [
      { value: "VietGAP", label: "Chuẩn canh tác nông nghiệp an toàn" },
      { value: "OCOP 5★", label: "Chuỗi đặc sản miệt vườn tiêu biểu" },
      { value: "0% Nhựa", label: "Bao bì sinh thái thân thiện môi trường" },
    ],
    ttsScript:
      "Bạn đang khám phá Miệt vườn sinh thái Phong Điền — vành đai xanh nông nghiệp hữu cơ của thành phố Cần Thơ. Tại đây, các hợp tác xã áp dụng quy trình canh tác sạch, chế biến sâu trà mãng cầu, mật ong hoa nhãn và gắn mã truy xuất nguồn gốc minh bạch. Hãy xoay khung hình 360 độ để cảm nhận không gian miệt vườn xanh mát.",
    relatedProductSlugs: [
      "lo-hoa-nghe-thuat-lang-hoa-mien-tay",
      "tach-tra-su-miet-vuon-tay-do",
      "den-bao-thuong-ho-cai-rang",
    ],
  },
  {
    id: "lang-nghe-thu-cong",
    number: "04",
    title: "Không gian Làng nghề & OCOP",
    tagline: "Tinh hoa bàn tay nghệ nhân đan tre, gốm mỹ nghệ đất Tây Đô",
    location: "Quận Bình Thủy, TP. Cần Thơ",
    zone: "Thủ công mỹ nghệ",
    zoneColor: "var(--craft)",
    thumbnail: "/images/hero-cantho-pavilion.jpg",
    tourUrl: "https://vtour.cloud/0cdw87ml/stve3ty6/#node4",
    description:
      "Khám phá khu trưng bày nghề đan đát, gốm mỹ nghệ và các sản phẩm OCOP đạt chuẩn xuất khẩu của thành phố Cần Thơ.",
    intro:
      "Không gian Làng nghề & OCOP Bình Thủy tôn vinh những người giữ lửa nghề truyền thống như đan tre tầm vông, gốm phù sa sông Hậu và dệt chiếu thủ công. Tại đây, các tác phẩm được số hóa 3D sắc nét giúp nhà nhập khẩu và khách tham quan kiểm tra từng đường nét thủ công ngay trên trình duyệt.",
    storyLead:
      "Khi di sản thủ công trăm năm bước vào không gian số 3D & AR để chinh phục thị trường quốc tế.",
    storyBlocks: [
      {
        heading: "Bối cảnh làng nghề Bình Thủy",
        body: "Các làng nghề ven sông Hậu từ lâu đã nổi tiếng với sản phẩm mây tre đan bền đẹp và đồ gốm mộc mạc. Việc kết hợp thiết kế đương đại giúp sản phẩm dễ dàng ứng dụng vào không gian sống hiện đại.",
      },
      {
        heading: "Số hóa 3D hỗ trợ xúc tiến thương mại",
        body: "Thay vì chỉ xem ảnh 2D tĩnh, đối tác nước ngoài có thể xoay 360° từng mẫu đèn tre, bình gốm và đặt thử vào không gian nội thất qua tính năng AR chuẩn kích thước thực.",
      },
      {
        heading: "Tạo sinh kế bền vững cho nghệ nhân",
        body: "Mỗi đơn hàng xuất khẩu trực tiếp góp phần duy trì thu nhập ổn định cho hàng trăm hộ gia đình làng nghề và khuyến khích thế hệ trẻ tiếp nối nghề truyền thống.",
      },
    ],
    steps: [
      {
        index: 1,
        title: "Tuyển chọn nguyên liệu tự nhiên",
        detail: "Tre tầm vông trưởng thành và đất sét phù sa sông Hậu được khai thác có kiểm soát, tái tạo bền vững.",
        nodeHash: "#node4",
      },
      {
        index: 2,
        title: "Chế tác thủ công tỉ mỉ",
        detail: "Từng họa tiết hoa sen, sóng nước và nan tre đan được nghệ nhân hoàn thiện hoàn toàn bằng tay.",
        nodeHash: "#node2",
      },
      {
        index: 3,
        title: "Chuẩn hóa xuất khẩu & 3D/AR",
        detail: "Đóng gói sinh thái, chứng nhận OCOP và xuất bản mô hình 3D + thuyết minh AI đa nền tảng.",
        nodeHash: "#node1",
      },
    ],
    metrics: [
      { value: "100%", label: "Chế tác thủ công từ nguyên liệu xanh" },
      { value: "1:1 AR", label: "Hiển thị chuẩn kích thước thực tế" },
      { value: "OCOP", label: "Sản phẩm tiêu biểu xuất khẩu Cần Thơ" },
    ],
    ttsScript:
      "Chào mừng bạn đến với Không gian Làng nghề và sản phẩm OCOP tại quận Bình Thủy, thành phố Cần Thơ. Đây là nơi quy tụ tinh hoa nghề đan tre sinh thái và gốm mỹ nghệ phù sa sông Hậu. Mời bạn khám phá không gian trưng bày 360 độ và chọn xem các tác phẩm 3D, AR ngay phía dưới.",
    relatedProductSlugs: [
      "tach-tra-su-miet-vuon-tay-do",
      "tuong-rong-ngoc-my-nghe-cuu-long",
      "lo-hoa-nghe-thuat-lang-hoa-mien-tay",
    ],
  },
];

export function getTourSceneById(id: string): TourScene | undefined {
  return TOUR_360_SCENES.find((s) => s.id === id);
}

export function getAdjacentTourScenes(id: string): {
  prev: TourScene;
  next: TourScene;
} {
  const idx = TOUR_360_SCENES.findIndex((s) => s.id === id);
  const safeIdx = idx === -1 ? 0 : idx;
  const total = TOUR_360_SCENES.length;
  return {
    prev: TOUR_360_SCENES[(safeIdx - 1 + total) % total],
    next: TOUR_360_SCENES[(safeIdx + 1) % total],
  };
}
