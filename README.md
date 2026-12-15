# Photo Sharing · Trần Đức Mạnh

[Mở trong GitHub Codespaces](https://codespaces.new/Manh1401-art/PhotoSharing-FinalProject)

Final Project phát triển từ Lab 2 bằng React, Express, Mongoose và MongoDB. Người dùng có thể đăng ký, đăng nhập, xem hồ sơ, tải ảnh và bình luận. Ứng dụng dùng MongoDB thật ở cả Codespaces và máy cá nhân.

## Chạy trong GitHub Codespaces

1. Trong kho mã, chọn **Code → Codespaces → Create codespace on main**.
2. Chờ lệnh cài đặt trong `.devcontainer/devcontainer.json` hoàn tất. Nếu bỏ qua bước tạo môi trường, chạy `npm ci --include=dev` tại thư mục gốc.
3. Trong Terminal, chạy `npm run dev`. Lần đầu cần Internet để tải MongoDB 7.0.24. Đợi hai dòng `MongoDB connected` và `Photo Sharing: http://localhost:3000`.
4. Vào **Ports**, mở cổng **3000** trong trình duyệt. Giữ cổng ở chế độ riêng tư. Chỉ cần một Terminal.

Đăng nhập thử bằng **kenobi** / **photo123**, hoặc bấm **Create account**. Các tài khoản mẫu khác là ripley, took, ludgate, malcolm và ousterhout với cùng mật khẩu thử nghiệm. Chỉ dùng dữ liệu thử.

## Chạy trên máy cá nhân

Dùng Node.js 22.12+ hoặc 24 LTS. Giải nén hoặc clone kho mã rồi mở Terminal tại thư mục chứa package.json.

```bash
npm ci --include=dev
npm run dev
```

Mở http://localhost:3000. Trên Windows cũng có thể nhấp đúp `CHAY_MONGODB.cmd` sau khi cài Node.js. Dừng bằng Ctrl+C. Sau khi sửa mã, khởi động lại bằng `npm run dev` và tải lại trang.

## Dữ liệu và phiên

- Mặc định, `server/db/local.js` dùng mongodb-memory-server-core để khởi động tiến trình mongod trên loopback. WiredTiger ghi dữ liệu xuống đĩa. Thư mục `.photo-sharing-manh/mongodb` nằm trong thư mục dự án trên Codespaces hoặc thư mục cá nhân trên máy cục bộ.
- Mỗi Codespace có dữ liệu riêng. Dừng rồi mở lại cùng Codespace giữ dữ liệu. Xóa Codespace sẽ mất dữ liệu phát sinh. Git lưu mã nguồn và 12 ảnh mẫu, bỏ qua cơ sở dữ liệu, ảnh mới và tệp .env.
- Khi cả ba bộ sưu tập trống, `server/db/seed.js` nạp 6 người dùng, 12 ảnh và 13 bình luận. Ảnh nằm trong `server/images`. MongoDB lưu tên tệp, mã chủ sở hữu, thời điểm tạo và bình luận.
- Express giữ phiên trong bộ nhớ, do đó khi khởi động lại cần đăng nhập lại. Mật khẩu được băm bằng PBKDF2 với salt riêng.
- Nếu dùng MongoDB sẵn có, sao chép `server/.env.example` thành `server/.env` và đặt DB_URL cùng MONGODB_DB cho cơ sở dữ liệu riêng. Khi đã có URL, ứng dụng dùng máy chủ được chỉ định. Không đưa thông tin kết nối lên Git.

## Tra cứu mã nguồn

| Chức năng | Giao diện | Điểm xử lý tại server/api.js |
|---|---|---|
| Đăng ký | src/components/LoginRegister/index.jsx | POST /user |
| Đăng nhập | src/components/LoginRegister/index.jsx | POST /admin/login |
| Khôi phục phiên | src/App.jsx | GET /admin/session |
| Đăng xuất | src/components/TopBar/index.jsx | POST /admin/logout |
| Xem hồ sơ | src/components/UserDetail/index.jsx | GET /user/:id |
| Xem ảnh | src/components/UserPhotos/index.jsx | GET /photosOfUser/:id |
| Bình luận | src/components/UserPhotos/index.jsx | POST /commentsOfPhoto/:photo_id |
| Tải ảnh | src/components/TopBar/index.jsx | POST /photos/new |

Ví dụ khi nhấn **Post**, hàm submit trong UserPhotos gửi nội dung qua src/lib/fetchModelData.js. Hàm này thêm tiền tố /api. Express trong dev.js chuyển yêu cầu đến server/api.js. Máy chủ lấy tác giả từ phiên đăng nhập, kiểm tra nội dung và gọi db.comment trong server/db/store.js. Mongoose dùng $push để thêm bình luận vào mảng comments. React nhận bình luận vừa lưu và cập nhật danh sách.

## Kiểm tra

Chạy `npm run check` để kiểm tra mã, giao diện, API, MongoDB và dựng giao diện. Các bài kiểm thử API dùng cơ sở dữ liệu tạm riêng.

Để kiểm tra lưu trữ, tạo tài khoản mới, tải một ảnh nhỏ bằng **Add Photo**, viết bình luận, dừng bằng Ctrl+C và chạy lại. Đăng nhập bằng tài khoản vừa tạo, vào **View photos** và kiểm tra lại ảnh cùng bình luận.
