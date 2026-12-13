import Link from "next/link";
import PolicyFeedback from "@/components/PolicyFeedback";
import ScrollToTopButton from "@/components/ScrollToTopButton";

export const metadata = {
  title: "Chính sách bảo vệ dữ liệu cá nhân | STEM Lab",
  description:
    "Chính sách bảo vệ dữ liệu cá nhân của STEM Lab theo Luật Bảo vệ dữ liệu cá nhân và Nghị định 356/2025/NĐ-CP.",
};

const POLICY_SECTIONS = [
  { id: "don-vi-xu-ly", title: "1. Đơn vị xử lý và phạm vi áp dụng" },
  { id: "du-lieu-thu-thap", title: "2. Dữ liệu cá nhân được thu thập" },
  { id: "muc-dich-xu-ly", title: "3. Mục đích và căn cứ xử lý" },
  { id: "quyen-khach-hang", title: "4. Quyền và thủ tục thực hiện" },
  { id: "luu-tru-xoa-huy", title: "5. Lưu trữ, sao lưu và xóa hủy" },
  { id: "chia-se-du-lieu", title: "6. Chia sẻ và chuyển dữ liệu" },
  { id: "bao-ve-su-co", title: "7. Bảo vệ dữ liệu và xử lý sự cố" },
  { id: "du-lieu-tre-em", title: "8. Dữ liệu trẻ em và người đại diện" },
  { id: "hieu-luc-cap-nhat", title: "9. Hiệu lực và cập nhật chính sách" },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-background">
      {/* Banner tiêu đề toàn chiều rộng */}
      <section className="bg-gradient-to-r from-primary-dark via-primary to-emerald-600 text-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          {/* Breadcrumb */}
          <nav
            aria-label="Đường dẫn"
            className="flex flex-wrap items-center gap-2 text-xs text-emerald-100 sm:text-sm"
          >
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
                aria-hidden="true"
              >
                <path d="m3 10 9-7 9 7" />
                <path d="M5 10v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10" />
              </svg>
              <span>Trang chủ</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span>Hỗ trợ</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-white">
              Chính sách bảo vệ dữ liệu cá nhân
            </span>
          </nav>

          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-4xl">
            Chính sách bảo vệ dữ liệu cá nhân
          </h1>
          <p className="mt-2 text-sm text-emerald-100/95">
            Áp dụng cho học sinh, phụ huynh và người dùng trên nền tảng STEM Lab
            · Hiệu lực từ ngày 01/01/2026
          </p>
        </div>
      </section>

      {/* Bố cục 2 cột giống trang trung tâm hỗ trợ */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
          {/* Cột trái: Mục lục & Điều hướng hỗ trợ */}
          <aside className="w-full shrink-0 space-y-5 lg:sticky lg:top-20 lg:w-72">
            <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
              <h2 className="text-sm font-bold tracking-wide text-text-primary uppercase">
                Nội dung chính sách
              </h2>
              <ul className="mt-3 space-y-1">
                {POLICY_SECTIONS.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="block rounded-lg px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-secondary-light hover:text-primary"
                    >
                      {item.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-border bg-surface p-5 shadow-xs">
              <h2 className="text-sm font-bold tracking-wide text-text-primary uppercase">
                Hỗ trợ tài khoản
              </h2>
              <ul className="mt-3 space-y-1.5 text-sm">
                <li>
                  <Link
                    href="/dang-ky"
                    className="block rounded-lg px-3 py-2 font-medium text-primary transition-colors hover:bg-secondary-light"
                  >
                    Đăng ký tài khoản STEM Lab
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dang-nhap"
                    className="block rounded-lg px-3 py-2 text-text-secondary transition-colors hover:bg-secondary-light hover:text-primary"
                  >
                    Đăng nhập tài khoản
                  </Link>
                </li>
                <li>
                  <a
                    href="mailto:hotro@stemlab.vn"
                    className="block rounded-lg px-3 py-2 text-text-secondary transition-colors hover:bg-secondary-light hover:text-primary"
                  >
                    Liên hệ bộ phận hỗ trợ
                  </a>
                </li>
              </ul>
            </div>
          </aside>

          {/* Cột phải: Nội dung chi tiết chính sách */}
          <article className="min-w-0 flex-1 rounded-2xl border border-border bg-surface p-6 shadow-xs sm:p-9 lg:p-10">
            <h2 className="text-2xl font-bold text-primary sm:text-[26px]">
              Chính sách về Dữ liệu cá nhân
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-text-secondary sm:text-[15px]">
              STEM Lab cam kết tôn trọng và bảo vệ dữ liệu cá nhân của học sinh,
              phụ huynh và người dùng phù hợp với{" "}
              <strong>Luật Bảo vệ dữ liệu cá nhân</strong> và{" "}
              <strong>Nghị định 356/2025/NĐ-CP</strong>. Chính sách này giải
              thích rõ loại dữ liệu chúng tôi thu thập, mục đích sử dụng, quyền
              của bạn và cách chúng tôi bảo vệ thông tin trong suốt quá trình
              học tập trên nền tảng.
            </p>

            <div className="mt-8 space-y-8 text-sm leading-relaxed text-text-secondary sm:text-[15px]">
              {/* Mục 1 */}
              <section id="don-vi-xu-ly" className="scroll-mt-20 space-y-3">
                <h3 className="text-lg font-bold text-text-primary">
                  1. Thông tin về đơn vị xử lý và phạm vi áp dụng
                </h3>
                <p>
                  Chính sách này áp dụng đối với toàn bộ dữ liệu cá nhân của
                  người dùng, học sinh và người đại diện theo pháp luật khi đăng
                  ký tài khoản, truy cập hoặc sử dụng các dịch vụ học tập, thí
                  nghiệm mô phỏng và bài tập thực hành trên nền tảng{" "}
                  <strong>STEM Lab</strong>.
                </p>
                <p>
                  STEM Lab đóng vai trò là Bên Kiểm soát dữ liệu cá nhân hoặc
                  Bên Kiểm soát và xử lý dữ liệu cá nhân đối với các dữ liệu thu
                  thập trực tiếp trên hệ thống. Việc cùng thuộc một hệ sinh thái
                  không đồng nghĩa với việc tự động chia sẻ dữ liệu giữa các đơn
                  vị khác nhau nếu chưa có căn cứ pháp lý hoặc sự đồng ý hợp lệ.
                </p>
                <div className="rounded-xl border border-emerald-200 bg-secondary-light/70 p-4 text-sm">
                  <p className="font-semibold text-primary-dark">
                    Đầu mối tiếp nhận yêu cầu bảo vệ dữ liệu cá nhân:
                  </p>
                  <ul className="mt-2 space-y-1 text-text-secondary">
                    <li>
                      <strong>Bộ phận phụ trách:</strong> Ban Quản trị &amp; Bảo
                      vệ dữ liệu STEM Lab
                    </li>
                    <li>
                      <strong>Email tiếp nhận:</strong>{" "}
                      <a
                        href="mailto:hotro@stemlab.vn"
                        className="font-medium text-primary hover:underline"
                      >
                        hotro@stemlab.vn
                      </a>
                    </li>
                    <li>
                      <strong>Phạm vi hỗ trợ:</strong> Tiếp nhận yêu cầu thực
                      hiện quyền chủ thể dữ liệu, khiếu nại, góp ý và thông báo
                      sự cố liên quan đến dữ liệu cá nhân.
                    </li>
                  </ul>
                </div>
              </section>

              {/* Mục 2 */}
              <section id="du-lieu-thu-thap" className="scroll-mt-20 space-y-3">
                <h3 className="text-lg font-bold text-text-primary">
                  2. Dữ liệu cá nhân được thu thập
                </h3>
                <p>
                  STEM Lab tuân thủ nguyên tắc tối thiểu hóa dữ liệu: chỉ thu
                  thập và xử lý những thông tin thực sự cần thiết cho mục đích
                  đã thông báo rõ ràng, dựa trên sự đồng ý tự nguyện của người
                  dùng hoặc các trường hợp theo quy định pháp luật.
                </p>
                <ul className="list-disc space-y-2 pl-5">
                  <li>
                    <strong>Thông tin định danh &amp; tài khoản:</strong> Họ và
                    tên, tên tài khoản đăng nhập, mật khẩu (được mã hóa), email
                    (nếu người dùng cung cấp).
                  </li>
                  <li>
                    <strong>Thông tin học tập:</strong> Khối lớp theo học (lớp 6
                    – lớp 9), tiến độ hoàn thành bài học, kết quả thực hành thí
                    nghiệm và nội dung người dùng gửi lên hệ thống.
                  </li>
                  <li>
                    <strong>Dữ liệu kỹ thuật &amp; sử dụng dịch vụ:</strong>{" "}
                    Nhật ký truy cập, loại thiết bị, trình duyệt và thông tin xử
                    lý sự cố nhằm đảm bảo hệ thống vận hành ổn định.
                  </li>
                  <li>
                    <strong>Dữ liệu cá nhân nhạy cảm:</strong> Trong trường hợp
                    có phát sinh việc thu thập dữ liệu nhạy cảm theo Điều 4 Nghị
                    định 356/2025/NĐ-CP (như hình ảnh, giọng nói, hành vi trực
                    tuyến hoặc dữ liệu xác minh), STEM Lab sẽ thông báo rõ ràng
                    trước khi thu thập và áp dụng biện pháp bảo mật tăng cường.
                  </li>
                </ul>
              </section>

              {/* Mục 3 */}
              <section id="muc-dich-xu-ly" className="scroll-mt-20 space-y-3">
                <h3 className="text-lg font-bold text-text-primary">
                  3. Mục đích và căn cứ xử lý dữ liệu cá nhân
                </h3>
                <ul className="list-disc space-y-2 pl-5">
                  <li>
                    <strong>Cung cấp dịch vụ học tập:</strong> Khởi tạo, xác
                    thực tài khoản, lưu trữ tiến trình học tập và cung cấp các
                    bài thực hành STEM phù hợp với từng khối lớp.
                  </li>
                  <li>
                    <strong>Duy trì và cải thiện hệ thống:</strong> Theo dõi sự
                    cố kỹ thuật, xử lý phản hồi của người dùng và nâng cao chất
                    lượng nội dung giảng dạy.
                  </li>
                  <li>
                    <strong>Phát triển dịch vụ mới:</strong> Chỉ thực hiện khi
                    đã thông báo minh bạch và có sự đồng ý riêng biệt của người
                    dùng.
                  </li>
                  <li>
                    <strong>Cá nhân hóa trải nghiệm học tập:</strong> Đề xuất
                    bài học phù hợp khi có thông báo cụ thể; nếu áp dụng xử lý
                    tự động hoặc AI, người dùng sẽ được thông báo nguyên tắc
                    hoạt động và có quyền từ chối.
                  </li>
                  <li>
                    <strong>Liên hệ và hỗ trợ:</strong> Giải đáp thắc mắc, thông
                    báo cập nhật quan trọng liên quan đến tài khoản. Các thông
                    báo tiếp thị hoặc quảng bá (nếu có) chỉ gửi khi người dùng
                    đồng ý riêng biệt và có thể hủy bất kỳ lúc nào mà không ảnh
                    hưởng đến dịch vụ học tập cốt lõi.
                  </li>
                  <li>
                    <strong>An toàn và phòng chống gian lận:</strong> Bảo vệ tài
                    khoản người dùng, phát hiện truy cập bất thường và ngăn chặn
                    hành vi lạm dụng hệ thống.
                  </li>
                </ul>
                <p>
                  Sự đồng ý của người dùng phải rõ ràng, tự nguyện, theo từng
                  mục đích cụ thể và có thể kiểm chứng. Sự im lặng hoặc tiếp tục
                  sử dụng website không được coi là sự đồng ý. Bạn có thể yêu
                  cầu <strong>rút lại sự đồng ý</strong> bất cứ lúc nào thông
                  qua email{" "}
                  <a
                    href="mailto:hotro@stemlab.vn"
                    className="font-medium text-primary hover:underline"
                  >
                    hotro@stemlab.vn
                  </a>
                  ; việc rút lại không làm ảnh hưởng đến tính hợp pháp của quá
                  trình xử lý trước đó.
                </p>
              </section>

              {/* Mục 4 */}
              <section id="quyen-khach-hang" className="scroll-mt-20 space-y-3">
                <h3 className="text-lg font-bold text-text-primary">
                  4. Quyền của khách hàng và thủ tục thực hiện
                </h3>
                <p>
                  Theo Điều 4 Luật Bảo vệ dữ liệu cá nhân, bạn có đầy đủ các
                  quyền: được biết, đồng ý hoặc không đồng ý, rút lại sự đồng ý,
                  xem và chỉnh sửa dữ liệu, yêu cầu cung cấp/xuất dữ liệu, yêu
                  cầu xóa hoặc hạn chế xử lý, phản đối xử lý dữ liệu, cũng như
                  khiếu nại và yêu cầu áp dụng biện pháp bảo vệ.
                </p>
                <p>
                  Song song đó, người dùng có trách nhiệm cung cấp thông tin
                  chính xác, bảo mật thông tin đăng nhập tài khoản và thông báo
                  kịp thời cho STEM Lab khi nghi ngờ có truy cập trái phép.
                </p>
                <div className="rounded-xl border border-border bg-slate-50 p-4">
                  <p className="font-semibold text-text-primary">
                    Thời hạn tiếp nhận và xử lý yêu cầu (theo Điều 5 Nghị định
                    356/2025/NĐ-CP):
                  </p>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5">
                    <li>
                      <strong>Phản hồi tiếp nhận ban đầu:</strong> Trong vòng{" "}
                      <strong>02 ngày làm việc</strong> kể từ khi nhận yêu cầu
                      hợp lệ.
                    </li>
                    <li>
                      <strong>Xem, chỉnh sửa, cung cấp dữ liệu:</strong> Tối đa{" "}
                      <strong>10 ngày</strong> (15 ngày nếu có liên quan đến bên
                      thứ ba).
                    </li>
                    <li>
                      <strong>
                        Rút lại sự đồng ý, hạn chế hoặc phản đối xử lý:
                      </strong>{" "}
                      Tối đa <strong>15 ngày</strong> (20 ngày nếu cần thông báo
                      bên thứ ba ngừng xử lý).
                    </li>
                    <li>
                      <strong>Xóa dữ liệu cá nhân:</strong> Tối đa{" "}
                      <strong>20 ngày</strong> (30 ngày nếu liên quan đến bên
                      thứ ba), trừ trường hợp pháp luật quy định phải lưu trữ.
                    </li>
                    <li>
                      <strong>Yêu cầu áp dụng biện pháp bảo vệ:</strong> Tối đa{" "}
                      <strong>15 ngày</strong>. Trường hợp phức tạp chỉ được gia
                      hạn tối đa 01 lần kèm thông báo bằng văn bản nêu rõ lý do.
                    </li>
                  </ul>
                </div>
              </section>

              {/* Mục 5 */}
              <section id="luu-tru-xoa-huy" className="scroll-mt-20 space-y-3">
                <h3 className="text-lg font-bold text-text-primary">
                  5. Lưu trữ, sao lưu và xóa hủy dữ liệu
                </h3>
                <ul className="list-disc space-y-2 pl-5">
                  <li>
                    <strong>Thời hạn lưu trữ:</strong> Dữ liệu tài khoản và tiến
                    trình học tập được lưu trữ trong thời gian bạn duy trì tài
                    khoản tại STEM Lab hoặc theo thời hạn bắt buộc của pháp
                    luật.
                  </li>
                  <li>
                    <strong>Dữ liệu hoạt động &amp; nhật ký:</strong> Chỉ được
                    lưu trong khoảng thời gian cần thiết để vận hành, bảo mật và
                    khắc phục sự cố, không lưu trữ vô thời hạn.
                  </li>
                  <li>
                    <strong>Xóa hủy an toàn:</strong> Khi tài khoản bị xóa hoặc
                    hết mục đích sử dụng, dữ liệu sẽ được xóa vĩnh viễn trên hệ
                    thống chính và loại bỏ khỏi các bản sao lưu theo chu kỳ kiểm
                    soát, đảm bảo không thể khôi phục trái phép.
                  </li>
                </ul>
              </section>

              {/* Mục 6 */}
              <section id="chia-se-du-lieu" className="scroll-mt-20 space-y-3">
                <h3 className="text-lg font-bold text-text-primary">
                  6. Chia sẻ, chuyển giao và chuyển dữ liệu xuyên biên giới
                </h3>
                <p>
                  STEM Lab <strong>nghiêm cấm mua bán dữ liệu cá nhân</strong>{" "}
                  dưới mọi hình thức. Dữ liệu chỉ được chia sẻ trong phạm vi cần
                  thiết với các đối tác hạ tầng máy chủ, dịch vụ kỹ thuật hoặc
                  cơ quan nhà nước có thẩm quyền theo đúng quy định pháp luật.
                </p>
                <p>
                  Mọi bên xử lý dữ liệu hợp tác với STEM Lab đều phải ký thỏa
                  thuận bảo mật và xử lý dữ liệu ràng buộc nghĩa vụ bảo vệ thông
                  tin. Trường hợp có phát sinh chuyển dữ liệu cá nhân ra nước
                  ngoài (ví dụ sử dụng dịch vụ điện toán đám mây quốc tế), STEM
                  Lab thực hiện đánh giá tác động và tuân thủ đầy đủ Điều 12, 17
                  và 18 Nghị định 356/2025/NĐ-CP.
                </p>
              </section>

              {/* Mục 7 */}
              <section id="bao-ve-su-co" className="scroll-mt-20 space-y-3">
                <h3 className="text-lg font-bold text-text-primary">
                  7. Biện pháp bảo vệ dữ liệu và xử lý sự cố
                </h3>
                <ul className="list-disc space-y-2 pl-5">
                  <li>
                    <strong>Biện pháp kỹ thuật:</strong> Áp dụng mã hóa dữ liệu
                    khi truyền tải (HTTPS/TLS) và khi lưu trữ, phân quyền truy
                    cập theo nguyên tắc tối thiểu và rà soát an ninh định kỳ.
                  </li>
                  <li>
                    <strong>Biện pháp tổ chức:</strong> Nhân sự có quyền tiếp
                    cận dữ liệu đều bị ràng buộc cam kết bảo mật và chỉ được
                    thao tác trong phạm vi công việc được phân công.
                  </li>
                  <li>
                    <strong>Ứng phó và thông báo sự cố:</strong> Khi phát hiện
                    nguy cơ rò rỉ hoặc vi phạm dữ liệu cá nhân, STEM Lab lập tức
                    khoanh vùng khắc phục, ghi nhận hồ sơ và báo cáo cơ quan
                    chuyên trách trong vòng <strong>72 giờ</strong> theo Điều 23
                    Luật Bảo vệ dữ liệu cá nhân (Mẫu 08 Nghị định
                    356/2025/NĐ-CP), đồng thời thông báo tới người dùng bị ảnh
                    hưởng cùng hướng dẫn bảo vệ tài khoản.
                  </li>
                </ul>
              </section>

              {/* Mục 8 */}
              <section id="du-lieu-tre-em" className="scroll-mt-20 space-y-3">
                <h3 className="text-lg font-bold text-text-primary">
                  8. Dữ liệu trẻ em và người cần đại diện
                </h3>
                <p>
                  Vì STEM Lab phục vụ học sinh bậc THCS (lớp 6 – lớp 9), chúng
                  tôi đặc biệt chú trọng bảo vệ quyền và lợi ích tốt nhất của
                  trẻ em:
                </p>
                <ul className="list-disc space-y-2 pl-5">
                  <li>
                    <strong>Trẻ em dưới 7 tuổi:</strong> Việc thu thập và xử lý
                    dữ liệu cá nhân phải có sự đồng ý của cha, mẹ hoặc người
                    giám hộ hợp pháp.
                  </li>
                  <li>
                    <strong>Trẻ em từ đủ 7 tuổi trở lên:</strong> Phải có sự
                    đồng ý của{" "}
                    <strong>cả trẻ em và cha, mẹ hoặc người giám hộ</strong>{" "}
                    theo quy định pháp luật.
                  </li>
                  <li>
                    <strong>Ngừng xử lý dữ liệu:</strong> STEM Lab sẽ ngừng xử
                    lý và xóa dữ liệu khi phụ huynh, người giám hộ rút lại sự
                    đồng ý hoặc theo yêu cầu của cơ quan có thẩm quyền.
                  </li>
                </ul>
              </section>

              {/* Mục 9 */}
              <section
                id="hieu-luc-cap-nhat"
                className="scroll-mt-20 space-y-3"
              >
                <h3 className="text-lg font-bold text-text-primary">
                  9. Hiệu lực và cập nhật chính sách
                </h3>
                <p>
                  Chính sách bảo vệ dữ liệu cá nhân này có hiệu lực kể từ ngày{" "}
                  <strong>01/01/2026</strong>. Khi có thay đổi quan trọng về nội
                  dung hoặc mục đích xử lý dữ liệu, STEM Lab sẽ thông báo công
                  khai trên website trước khi áp dụng và xin lại sự đồng ý của
                  người dùng đối với các nội dung thuộc diện phải có sự đồng ý.
                </p>
              </section>
            </div>

            {/* Hộp phản hồi hữu ích ở cuối bài */}
            <PolicyFeedback />
          </article>
        </div>
      </div>

      <ScrollToTopButton />
    </div>
  );
}
