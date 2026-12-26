# Input Scanner: quét phiếu học sinh và điền form KoboToolbox

Chụp/quét phiếu khảo sát viết tay của học sinh tiểu học (tiếng Việt) bằng điện thoại, AI đọc đáp án từng câu, người dùng duyệt, rồi điền vào form KoboToolbox.

- **App quét phiếu (dùng trên điện thoại):** https://kui-nguyen.github.io/input-scanner/scan.html
- **Form Kobo:** https://ee-eu.kobotoolbox.org/x/XEoPvH71 (Enketo, 38 câu)
- **Repo:** https://github.com/kui-nguyen/input-scanner (public; ảnh mẫu và kết quả đọc KHÔNG nằm trong repo)

## Dùng app trên điện thoại

1. Mở https://kui-nguyen.github.io/input-scanner/scan.html (Android/iOS đều được).
2. Bấm ⚙ → chọn nhà cung cấp AI (Claude), dán API key, nhập model. Key chỉ lưu trong localStorage của máy bạn.
   - Model đang dùng: `nghi/claude-sonnet-5.6` qua gateway `https://api.nghimmo.com` (điền cả ô **Base URL** nếu app có hỏi; app hiện gọi thẳng api.anthropic.com — xem ghi chú dưới).
3. Bật camera → chụp phiếu (ảnh xoay ngang cũng được) hoặc chọn ảnh từ máy.
4. **Đọc câu này** (câu đang mở) hoặc **Đọc cả ảnh** (12 câu tiếp theo) → AI điền → bạn xem lại từng câu.
5. Bấm **Danh sách** để xem tổng quan → **Mở form Kobo (điền sẵn)** mở Enketo với đáp án trong URL → kiểm tra → tự bấm Submit.
   - Chưa có trường Base URL trong phần ⚙: nếu key của bạn đi qua gateway khác `api.anthropic.com`, sửa `CFG` đầu file `scan.js` hoặc dùng extension dưới đây.

## Cầu nối sang máy tính (extension Chrome)

Khi muốn điền form Kobo trên **máy tính** trong khi phiếu chụp ở điện thoại:

1. **Trên điện thoại:** màn hình Danh sách → **Sao chép JSON (cho máy tính)** → gửi đoạn JSON sang máy tính (Zalo/email/clipboard đồng bộ).
2. **Trên máy tính — cài extension một lần:**
   - Clone/download repo này, vào `chrome://extensions` → bật Developer mode → **Load unpacked** → chọn thư mục `extension/`.
3. **Trên máy tính:** mở form Kobo → copy JSON vào clipboard → bấm icon extension (hoặc puzzle → Input Scanner - Điền form Kobo) → panel góc dưới phải báo từng câu ✓/✘ → kiểm tra rồi tự bấm Submit.

JSON có dạng:
```json
{"form": "https://ee-eu.kobotoolbox.org/x/XEoPvH71", "root": "/aZuvNnzTKoKPWnZWHRbT2F/", "answers": {"<key câu>": ["giá trị"], "...": ["..."]}}
```

## Đo độ chính xác AI (17 ảnh mẫu, cần API key)

Ảnh mẫu `samples/` (17 phiếu thật) **chỉ nằm ở máy đã có sẵn**, không trong repo.

Cần biến môi trường:
- `ANTHROPIC_API_KEY` — key Claude (đặt bằng `setx ANTHROPIC_API_KEY "..."`, mở lại terminal sau khi đặt).
- `ANTHROPIC_BASE_URL` — nếu key đi qua gateway (hiện là `https://api.nghimmo.com`); không đặt thì dùng api.anthropic.com.

Chạy (Windows, từ thư mục gốc repo):
```powershell
powershell -ExecutionPolicy Bypass -File tools\run_read.ps1 17
```
- Kết quả lưu `tools/results.json` (CHÚ Ý: chạy lại sẽ GHI ĐÈ kết quả cũ — muốn chỉ chạy lại các ảnh lỗi thì thêm `--retry-err`).
- Mỗi ảnh tốn ~6.500–8.200 token. Đang chờ: 17 ảnh chưa chạy đủ vì hết token.
- Sau khi chạy xong, **so kết quả trong results.json với từng ảnh gốc trong samples/** để đo độ chính xác (chưa làm lần nào).

## Cấu trúc

| File | Vai trò |
|---|---|
| `scan.html`, `scan.js` | App chính: camera, gọi AI, duyệt đáp án, link điền sẵn, xuất JSON |
| `schema.json` | Cấu trúc 38 câu form Kobo (key, loại, lựa chọn). Lấy lại nếu form bị sửa |
| `extension/` | Chrome MV3: `fill.js` đọc clipboard, tự điền form theo `data-name` (chuẩn Enketo) |
| `index.html`, `app.js`, `scanner.js`, `overlay.js`, `sw.js`, `manifest.json` | Công cụ phụ quét input/form trên trang (PWA + bookmarklet) |
| `tools/test_read.py`, `tools/run_read.ps1` | Chạy AI đọc ảnh mẫu, ghi `tools/results.json` |
| `tools/mock_kobo.html` | Trang giả lập form Kobo để test extension không cần form thật |
| `tools/test_payload.json` | JSON mẫu để test extension |
| `samples/` | 17 ảnh phiếu thật (KHÔNG trong repo, ở máy có sẵn) |

## Lưu ý

- **Không tự bấm Submit** — app/extension chỉ điền, người dùng xem lại và tự submit.
- Câu chọn một có hai ô có dấu hoặc ô bị tô kín: app gắn nhãn nghi ngờ (badge "nghi ngờ"), người dùng tự quyết.
- GitHub Pages deploy tự động từ branch `main` (push xong là site cập nhật sau ~1 phút).
- API key KHÔNG lưu trong repo. Đã từng có key bị dán vào chat: nên xóa key cũ, tạo key mới.
