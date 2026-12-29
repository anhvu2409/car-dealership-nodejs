# MongoDB của TPV Auto

Backend đang dùng `tpv_auto`. Trong VS Code, mở MongoDB, làm mới kết nối Atlas và chọn database này. Chỉ dùng `test` và `shoppingOnline` để đối chiếu lịch sử. Tệp `.env` nằm trong thư mục `server`. Tên database trong URI được ưu tiên, nếu URI chỉ có địa chỉ cụm thì backend lấy `DB_DATABASE`.

## Bổ sung phiên bản 3

Các model mới nằm trong `models/Market.js`. Server khởi tạo chỉ mục trước khi mở cổng. Không cần chạy lại lệnh nhập dữ liệu mẫu. Admin cũ chưa có trường role dùng quyền admin. Manager quản lý vận hành nhưng không quản lý nhân viên, khóa tài khoản hay đọc nhật ký. Sales xem khách, kho và đơn, xử lý yêu cầu, ghi chú và chat.

| Collection | Nội dung và quy tắc |
|---|---|
| units | Một VIN duy nhất trên toàn kho. product trỏ tới products. Giữ thông tin giá nhập, giá xuất, thời gian và mã đơn hoặc lượt giữ xe. |
| holds | Liên kết khách, mẫu xe và VIN nội bộ. Lưu thông tin đối soát kể cả khi hết hạn. Bản ghi quá hạn còn trong DB, trạng thái expired được tính khi đọc. |
| galleryimages | Ảnh bổ sung, tối đa 12 ảnh mỗi mẫu. products.gallery chứa các mã ảnh. Ảnh bìa cũ vẫn trong vehicle_photos. |
| activities, notices | Lịch sử 20 mẫu gần nhất, theo dõi giảm giá, thông báo riêng theo khách. |
| resets | Mã xác nhận được lưu ở dạng băm có khóa, giới hạn số lần thử và tự dọn bằng TTL. |
| contents, vouchers | Nội dung xuất bản và mã giảm giá. Đơn lưu số tiền giảm cùng mã đã áp dụng. |
| notes, messages | Ghi chú nội bộ và hội thoại tư vấn tách riêng theo khách. |
| posts | Tin bán và đánh giá cần duyệt. Chỉ bài approved xuất hiện công khai. |
| stafflogs | Người thao tác, đường dẫn, phương thức và mã HTTP. Không lưu nội dung gửi lên. |

`inquiries.slotKey` có chỉ mục duy nhất dạng sparse theo ngày, chi nhánh và giờ. Khi đóng yêu cầu, khóa được gỡ. Yêu cầu cũ chỉ có ngày vẫn là yêu cầu liên hệ, không khóa khung giờ. Không đổi tên chi nhánh đang có lịch mở mà chưa đối chiếu lịch cũ.

`products.managed` được bật từ lần nhập VIN đầu tiên. Đơn hàng mới giữ đủ VIN trong một giao dịch hoặc hủy toàn bộ thao tác. Hủy đơn giải phóng VIN, giao thành công ghi nhận xuất kho. Các mẫu cũ chưa nhập VIN vẫn nhận đơn theo quy trình cũ. Không xóa mẫu đã có lịch sử VIN.

## Cấu trúc phiên bản 2

| Collection | Nội dung | Liên kết và quy tắc |
|---|---|---|
| `products` | Xe, giá VNĐ, hãng, nhiên liệu, số chỗ, cờ xe mẫu, khóa tìm kiếm | `category._id` trỏ tới danh mục. Giá là số nguyên dương |
| `categories` | Kiểu dáng | Tên duy nhất, tên mới hiển thị theo mã danh mục |
| `vehicle_photos` | Ảnh nhị phân và loại MIME | Mỗi ảnh có cùng `_id` với xe |
| `customers` | Hồ sơ, trạng thái kích hoạt, thông tin xác thực | Tên đăng nhập và email có chỉ mục duy nhất riêng. Tài khoản mới dùng bcrypt. Tài khoản cũ nâng cấp sau đăng nhập thành công với mật khẩu dài tối đa 72 byte |
| `admins` | Quản trị viên | Tách biệt tài khoản khách |
| `preferences` | Xe yêu thích và so sánh | `_id` là mã khách. Tối đa 200 xe lưu và 3 xe so sánh |
| `carts` | Giỏ hiện tại | Một giỏ mỗi `customer._id`. Mỗi dòng lưu `product._id` và số lượng 1–99. API đọc giá từ kho |
| `orders` | Đơn xe và trạng thái | Giữ tên xe, giá và liên hệ tại lúc đặt. Ghi đơn và bỏ xe đã đặt khỏi giỏ trong một giao dịch |
| `inquiries` | Bán xe, trao đổi, lái thử, tư vấn | Mã yêu cầu duy nhất. `customerId` lấy từ tài khoản nếu đã đăng nhập. Không ghép hồ sơ bằng số điện thoại |
| `inquiry_limits` | Kiểm soát gửi lặp | Khóa theo dịch vụ và số điện thoại chuẩn hóa trong 60 giây. Chỉ mục TTL tự dọn sau khi hết hạn |
| `schema_migrations` | Lịch sử chuyển cấu trúc | Mốc `v2-vehicle-refs` ngăn chạy lại |

Giá trên web là giá tham khảo. Khi tạo đơn, backend đối chiếu giá từng xe với kho và trả 409 nếu đã đổi. Xe và ảnh được thêm, sửa hoặc xóa trong cùng một giao dịch. Khi xóa xe, backend loại mã xe khỏi giỏ và danh sách cá nhân, còn đơn đã đặt vẫn giữ giá cũ.

## API bổ sung

| Đường dẫn | Chức năng |
|---|---|
| GET `/api/customer/inventory` | Tìm theo `q`, `keyword`, `brand`, `cid`, `body`, `fuel`, `seats`, `max` hoặc `budget`, `ids`, sắp xếp `sort=low/high/new` và phân trang `page`, `limit` |
| POST `/api/customer/products/:id/estimate` | Nhận `percent` trả trước, `rate` năm theo %, `months`. Lấy giá xe từ MongoDB để tính khoản vay |
| GET và PATCH `/api/customer/preferences` | Đọc hai danh sách hoặc cập nhật một xe qua `list` (saved/compare), `productId`, `selected` (boolean) |
| POST `/api/customer/preferences/merge` | Gộp danh sách khách vào danh sách tài khoản. Ưu tiên các xe có sẵn trên tài khoản khi chạm giới hạn |
| POST `/api/customer/inquiries` | Tiếp nhận yêu cầu, cho phép khách vãng lai |
| GET `/api/customer/inquiries` | 100 yêu cầu gần nhất của chính tài khoản |
| GET `/api/admin/inquiries`, PATCH `/api/admin/inquiries/:id` | Nhân viên lọc theo trạng thái và cập nhật tiến độ |

## Chuyển dữ liệu và kiểm thử

Phiên bản 2 đã chạy trên Atlas của dự án. Khởi động bình thường bằng `npm.cmd --prefix server start`. Không cần chạy lại bước nhập dữ liệu. Giao dịch yêu cầu Atlas hoặc MongoDB replica set.

Với cụm mới vừa nhập dữ liệu phiên bản 1, chạy từ thư mục chứa README. Xem trước trước khi áp dụng.

```powershell
npm.cmd --prefix server run db:migrate
npm.cmd --prefix server run db:migrate -- --apply
```

Chỉ áp dụng cho `tpv_auto`. Script kiểm tra liên kết danh mục, ảnh và giỏ. Bản sao trước chuyển đổi của riêng hai collection `products`, `carts` nằm trong `tpv_auto_backup_v1`. Ảnh, dữ liệu, bản sao và mốc chuyển được ghi trong một giao dịch. Việc tạo collection và chỉ mục thực hiện trước giao dịch. Nếu cần khôi phục, dừng ghi, giữ bản sao hiện tại và đối chiếu các thay đổi kể từ thời điểm chuyển trước khi phục hồi. Không trỏ ứng dụng vào database dự phòng vì nó chỉ có hai collection.

`npm.cmd --prefix server test` chạy trên MongoDB replica set tạm ở localhost. Lần đầu cần tải MongoDB 7.0.24. Kiểm thử tự tạo dữ liệu giả, không gửi email và không dùng Atlas. Chạy kiểm thử React bằng `npm.cmd --prefix client-customer test -- --watchAll=false --runInBand`.
