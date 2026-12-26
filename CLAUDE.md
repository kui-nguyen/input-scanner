# Input Scanner: quét phiếu học sinh và điền form KoboToolbox

Tài liệu bàn giao: đọc file này trước khi làm tiếp. Không lưu API key trong thư mục này.

## Mục tiêu
Người dùng cầm điện thoại, chụp/quét phiếu khảo sát viết tay của học sinh tiểu học (tiếng Việt). AI đọc đáp án từng câu, người dùng duyệt, rồi mở form Kobo đã điền sẵn để tự bấm Submit.

Form Kobo: https://ee-eu.kobotoolbox.org/x/XEoPvH71 (Enketo, 38 câu: text, chọn một, chọn nhiều, có bảng ma trận).

## Các phần của project
- `scan.html`, `scan.js`: app chính (web, camera, đi từng câu, gọi AI, danh sách đáp án, tạo link điền sẵn). Không cần server riêng: key AI nhập trong ⚙ và lưu trong localStorage của điện thoại.
- `schema.json`: cấu trúc form lấy từ Enketo (key từng câu, loại `one`/`many`/`text`, các lựa chọn `[giá trị, nhãn]`). Phải lấy lại nếu form Kobo bị sửa.
- `index.html`, `app.js`, `scanner.js`, `overlay.js`, `sw.js`, `manifest.json`: công cụ phụ quét ô input/form trên trang HTML (PWA + bookmarklet).
- `extension/`: extension Chrome MV3 (bản sao `scanner.js`, `overlay.js`). Form Kobo có CSP chặn gọi ra ngoài nên extension không dùng được cho việc đọc AI.
- `tools/test_read.py`: chạy thử đọc 17 ảnh trong `samples/`. Cần biến môi trường `GEMINI_API_KEY` (hoặc `PROVIDER=claude` với `ANTHROPIC_API_KEY`). `tools/results.json` hiện chỉ là kết quả thử 1 ảnh, chưa phải kết quả chạy đủ.
- `samples/`: 17 ảnh phiếu thật (ảnh bị xoay ngang, chữ viết tay, có ô bị gạch/tô).

## Đã kiểm chứng
- Điền sẵn bằng URL hoạt động trên Enketo: `FORM?d[/aZuvNnzTKoKPWnZWHRbT2F/<key>]=<giá trị>`; chọn nhiều nối bằng dấu cách; đã thử text, chọn một, chọn nhiều, ma trận.
- Gemini API chạy với `gemini-3.8-flash` (`gemini-2.5-flash` đã bị Google tắt với tài khoản mới, trả 404).

## Chưa làm / việc tiếp theo
1. Chạy `tools/test_read.py` cho cả 17 ảnh và đối chiếu bằng mắt với ảnh gốc để đo độ chính xác (lần chạy đủ bị ngắt giữa chừng).
2. Thử `scan.js` với Gemini trên trình duyệt thật (mới chỉ thử script Python; code trong `scan.js` chỉ qua kiểm tra cú pháp).
3. Đưa thư mục lên host HTTPS (GitHub Pages hoặc Netlify) để camera điện thoại hoạt động; trên máy tính dùng `python -m http.server 8765 --bind 127.0.0.1` rồi mở `http://127.0.0.1:8765/scan.html`.
4. Câu chọn một có hai ô có dấu hoặc ô bị tô kín: app gắn nhãn nghi ngờ, người dùng tự quyết.

## Lưu ý
- API key: Gemini từ aistudio.google.com (đặt bằng `setx GEMINI_API_KEY "..."`, cần mở lại terminal; biến này theo từng tài khoản Windows, nên tài khoản khác phải đặt lại). Claude (`sk-ant-...`) cần nạp credit riêng ở console.anthropic.com. Từng có key bị dán vào chat: nên xóa và tạo key mới.
- Không tự gửi form Kobo; chỉ điền sẵn rồi người dùng bấm Submit.
- Ngôn ngữ giao tiếp với người dùng: tiếng Việt.
