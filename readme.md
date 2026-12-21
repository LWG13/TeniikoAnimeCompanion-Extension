# GIỚI THIỆU TENIIKO ANIME COMPANION – BẠN ĐỒNG HÀNH ĐÁNG YÊU TRÊN MỌI TRANG WEB

<p align="center">
  <img src="./logo.png" width="160" alt="Teniiko Anime Companion Logo">
</p>

## 🌟 Teniiko Anime Companion là gì?

**Teniiko Anime Companion** là tiện ích mở rộng (extension) giải trí mã nguồn mở, siêu nhẹ trên trình duyệt máy tính, đưa hai nhân vật mang bản sắc riêng lên màn hình khi bạn lướt web: **Tiniko** (cô nàng hồ ly hơi kiêu kỳ nhưng dễ dỗ dành) và **Liliana** (lấy cảm hứng từ *Liên Quân Mobile*).

<p align="center">
  <img src="./demo.png" width="480" alt="Demo Tiniko trên trình duyệt">
  <img src="./demo2.jpg" width="480" alt="Demo tương tác và minigame Teniiko">
</p>

Dự án phát triển trên nền tảng đa nhân vật của [LWG13/TeniikoAnimeCompanion-Extension](https://github.com/LWG13/TeniikoAnimeCompanion-Extension) (đã công bố trên [Unikorn](https://unikorn.vn/p/lilianawebpet)), phân chia rõ ràng giữa hai nhóm nội dung để dễ quản lý bản quyền, bảo trì sprite và mở rộng dài hạn:

* **Nhóm Original Character (OC):** Gồm **Tiniko** và các nhân vật gốc tự thiết kế — trọng tâm phát triển lâu dài, có cá tính riêng, hỗ trợ đầy đủ hệ thống mood, tương tác, lời thoại và sắp tới có minigame như **Cân bằng năng lượng**.
* **Nhóm Fan Tribute:** Gồm các bản tri ân cộng đồng như **Liliana** — tách riêng bộ tài nguyên, lời thoại và nhánh/cấu hình riêng để giữ mạch nhận diện rõ ràng và không trộn lẫn với lộ trình OC.

## 💖 Giải quyết vấn đề gì cho bạn?

Ngồi làm việc, học tập hay đọc tài liệu hàng giờ trước màn hình dễ gây căng thẳng, mệt mỏi và mất tập trung. Teniiko Anime Companion tạo ra những khoảng nghỉ ngắn nhẹ nhàng ngay trên trình duyệt: bước đi, ngồi nghỉ, chải đuôi, đổi mood hay thả vài câu thoại đúng lúc giúp màn hình bớt khô khan mà vẫn giữ tốc độ mượt mà.

## ✨ Các tính năng chính

* **Extension cực nhẹ & mượt mà:** Xây dựng bằng vanilla HTML/CSS/JS không phụ thuộc framework nặng, tiền tải frame theo ngữ cảnh, tối ưu sprite (hướng tới WebP/PNG gọn nhẹ, tầm 50–100 KB/ảnh) để hạn chế tốn RAM khi mở nhiều tab.
* **Hai nhân vật với bản sắc riêng:** Hỗ trợ chuyển đổi và đồng hành cùng hai nhân vật khác nhau — **Tiniko** (OC) và **Liliana** (Fan Tribute) — mỗi bên có bộ ảnh, nhịp chuyển động, cảm xúc và cấu hình riêng.
* **Chạm hitbox từng vùng cơ thể:** Nhận diện riêng các vùng `head`, `ear`, `body`, `tail` với chuỗi hoạt ảnh nhiều khung hình, kết hợp kéo thả và rơi xuống cạnh dưới màn hình tự nhiên.
* **Hệ thống mood động:** Điểm cảm xúc thay đổi liên tục theo từng tương tác (`click`, `hello`, khen ngợi, spam chọc hoặc thắng/thua/hụt sao trong game), ảnh hưởng trực tiếp tới sắc thái phản hồi của nhân vật.
* **Lời thoại theo ngữ cảnh & âm thanh:** Mỗi nhân vật có kho câu thoại riêng theo từng vùng chạm, mức mood và tình huống (chào hỏi, khen ngợi, chọc nhiều, phản ứng trong game), kèm hiệu ứng âm thanh tùy chọn.
* **Minigame Hứng sao kế thừa từ Lili & mở rộng:** Tích hợp khung host `petMinigameHost.js` cô lập CSS qua Shadow DOM, giữ lại minigame **Hứng sao** từ Liliana (đồng bộ cảm xúc và bong bóng thoại nổi bật trên lớp game) đồng thời sắp tới sẽ mở đường cho **Cân bằng năng lượng** của Tiniko.
* **Bảng điều khiển Pop-up nhanh:** Gọi/ẩn nhân vật, triệu hồi rơi xuống, chuyển ngồi/đứng, chào hỏi, khen ngợi, chải đuôi (nếu nhân vật hỗ trợ), cho ngủ hoặc mở minigame.
* **Bảo mật quyền riêng tư:** Chỉ hoạt động trong phạm vi hiển thị tiện ích trên trang và lưu trạng thái cục bộ (`chrome.storage.local`), không thu thập dữ liệu cá nhân hay lịch sử duyệt web.

## 🎯 Ai nên sử dụng?

* Học sinh, sinh viên, dân văn phòng cần bạn đồng hành nhẹ nhàng khi làm việc nhiều giờ trên trình duyệt.
* Người yêu thích anime, nhân vật hồ ly và các tiện ích desktop/web pet có chiều sâu tương tác.
* Lập trình viên, họa sĩ muốn dùng mã nguồn mở (vanilla HTML/CSS/JS) để thử nghiệm sprite, bộ lời thoại, hệ thống mood hoặc xây dựng nhân vật OC riêng.

## 🚀 Cách cài đặt (Tải & Giải nén)

Tương thích với các trình duyệt nhân Chromium như **Google Chrome, Microsoft Edge, Brave, Cốc Cốc**:

1. **Tải mã nguồn:** Truy cập kho [LWG13/TeniikoAnimeCompanion-Extension](https://github.com/LWG13/TeniikoAnimeCompanion-Extension) (hoặc tải gói `TeniikoAnimeCompanion.zip` nếu có sẵn trong bản phát hành/repo) và lưu về máy.
2. **Giải nén thư mục:** Giải nén ra một thư mục cố định trên máy (không nạp trực tiếp file `.zip` và không xóa thư mục sau khi cài).
3. **Nạp tiện ích:** Mở `chrome://extensions`, bật **Developer mode / Chế độ nhà phát triển**, chọn **Load unpacked / Tải tiện ích đã giải nén** và trỏ tới thư mục vừa giải nén.
4. **Trải nghiệm:** Ghim biểu tượng tiện ích trên thanh công cụ, chọn **Tiniko** hoặc **Liliana** để gọi nhân vật xuất hiện, sau đó kéo thả, chạm hitbox, theo dõi mood hoặc mở minigame hứng sao từ pop-up.

## 🛡️ Điểm khác biệt của Teniiko Anime Companion

* **Phân chia OC & Fan Tribute rõ ràng:** Tách bạch nhân vật gốc (**Tiniko**) khỏi bản fan tribute (**Liliana**) để giữ mạch thương hiệu, quản lý tài nguyên và lộ trình phát triển minh bạch.
* **Tương tác có chiều sâu hơn shimeji tĩnh:** Không chỉ lặp lại vài ảnh rời rạc; kết hợp hitbox đa vùng, mood biến thiên, lời thoại phân tầng và bong bóng thoại nổi bật khi chơi minigame.
* **Tối ưu cho cả trải nghiệm lẫn hiệu năng:** Giữ lõi `petEngine.js` gọn nhẹ, dễ thay sprite và dễ mở rộng thêm nhân vật mà không làm phình tiện ích.
