# Sổ Bài

Sổ điểm Tá lả và Binh dùng trên điện thoại, iPad và máy tính. Mỗi nhóm có 2–4 người, lịch chơi, mức tiền, bảng kết quả và thống kê riêng.

## Ghi điểm trên một máy

Mở [Sổ Bài trên GitHub Pages](https://tamducpham.github.io/so-bai/) hoặc tải `so-bai.html` rồi mở trong trình duyệt. Chọn người chơi, chỉnh số vòng và đặt mức tiền. Lịch mặc định là 12 ván Tá lả rồi 12 ván Binh.

- Tá lả hỗ trợ xếp hạng, móm, ù, đền làng và nhiều cây chốt tăng giá trong một ván.
- Binh cho nhập số chi ròng theo người hoặc theo cặp.
- Chạm một dòng để xem, sửa hoặc xoá ván. Chốt sổ tính số tiền cần trả sau khi gộp các vòng.
- Chọn **Chốt sổ → Tải tổng kết Excel** để lưu số dư, người trả và người nhận, kết quả từng ván và các khoản chốt. Khi có nhiều nhóm, chọn biểu tượng biểu đồ bên cạnh tên nhóm để tải chung một tệp Excel.

Trang GitHub Pages lưu điểm trong trình duyệt trên từng máy. Vào **Lịch sử → Tải bản sao** để sao lưu hoặc chuyển sổ sang máy khác. Mã nguồn trên GitHub không chứa dữ liệu buổi chơi.

## Xem điểm chung qua Wi-Fi

[Tải cả repo](https://github.com/tamducpham/so-bai/archive/refs/heads/master.zip), giải nén và chạy `Mo-ban-chung.cmd` trên Windows có Node.js. Trên hệ điều hành khác, chạy `node ban-chung.cjs`. Mở http://127.0.0.1:8765/ trên máy chủ, chọn **Mã QR kết nối** rồi quét bằng các thiết bị cùng mạng.

Mỗi nhóm chọn bàn của mình. Biểu tượng biểu đồ cạnh các nhóm mở bảng tổng hợp. Chờ trạng thái **Đã đồng bộ** trước khi đóng máy chủ.

Mọi người có mã QR đều có thể xem và sửa toàn bộ sổ chung. Chỉ dùng với mạng riêng tin cậy do máy chủ dùng HTTP. Để kết thúc phiên truy cập, đóng cửa sổ máy chủ. Mỗi lần khởi động tạo mã mời mới.

Xem [hướng dẫn](Huong-dan.txt) để biết thêm về luật chơi, kết nối và sao lưu.

## Kiểm tra và xuất bản

Chạy `node --test` để kiểm tra luật tính điểm. Khi GitHub Pages được cấu hình dùng GitHub Actions, mỗi lần cập nhật `master` sẽ chạy kiểm thử và xuất bản riêng file HTML ở trang chủ.
