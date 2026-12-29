# Car Dealership

A full-stack web application for managing a car dealership, including customer-facing storefront and an admin dashboard.

---

## TPV Auto · Hướng dẫn chạy và thử bản mới

Dùng Node.js 22 và MongoDB Atlas hoặc MongoDB replica set. Các thao tác đặt hàng, giữ xe và đặt lịch có dùng giao dịch. Giữ cấu hình kết nối trong `server/.env`. Tệp này chỉ ở máy của bạn.

Khi cài mới, mở PowerShell tại thư mục chứa README này, chạy lần lượt các lệnh sau.

```powershell
Set-Location client-customer
npm.cmd ci
npm.cmd run build
Set-Location ../client-admin
npm.cmd ci
npm.cmd run build
Set-Location ../server
npm.cmd ci
npm.cmd start
```

Nếu hai giao diện đã build và các thư viện đã cài, lần sau chỉ cần mở PowerShell tại `server` và chạy `npm.cmd start`. Mặc định truy cập [trang khách](http://localhost:9999/home) và [quản trị](http://localhost:9999/admin/). Khi chỉnh React, có thể chạy thêm `npm.cmd start` trong từng client. Cổng phụ thuộc vào máy. Đừng chạy thêm backend nếu cổng đã được sử dụng.

### Kiểm tra theo vai trò

1. Khách vào [kho xe](http://localhost:9999/inventory) chọn một xe, mở ảnh lớn, xem chi phí và nhấn **Đăng ký lái thử**. Khi chọn ngày, chỉ các giờ trống theo giờ Việt Nam còn hiện. Lịch có hiệu lực sau khi nhân viên xác nhận.
2. Đăng nhập khách rồi xem một xe, nhấn **Nhận thông báo giảm giá**. Mở [hồ sơ](http://localhost:9999/profile) để xem lịch sử, thay ảnh, xem thông báo và lượt giữ xe. Mục **Thêm** có chợ xe và chat. Bài đăng và đánh giá cần được duyệt. Điện thoại trên tin bán sẽ hiển thị công khai.
3. Đăng nhập quản trị. Mở **Kho xe → Hồ sơ xe và VIN** để bổ sung thông số, ảnh, kết quả kiểm tra và nhập từng xe. Từ VIN đầu tiên, kho của mẫu đó được kiểm soát theo từng xe. Chỉ nhập VIN thật trong kho thật. Mẫu đánh dấu tham khảo không nhận cọc. Khi bán qua đơn hàng, cập nhật trạng thái đơn để xuất kho, tránh xuất trực tiếp lần nữa.
4. **Quản lý → Nội dung** cho phép thêm chi nhánh, liên kết bản đồ, liên hệ Zalo hoặc Messenger, banner, tin tức, hãng và phí từng khu vực. Tên hãng cần trùng với tên trong Kho xe. Với chi phí lăn bánh, nhập hai số cách nhau bằng dấu phẩy, lần lượt là tỷ lệ phần trăm và tổng phí khác bằng đồng. Các ước tính chỉ dùng để tham khảo.
5. **Thanh bên** còn có lịch hẹn, chăm sóc khách, chat, duyệt bài, giữ xe, mã giảm giá, nhật ký và nhân viên. Mã giảm giá hiện giảm số tiền cố định, dùng nhiều lần đến hết ngày được chọn hoặc đến khi tắt. Trang tổng quan có bộ lọc thời gian, tải Excel các đơn trong kỳ và in qua trình duyệt để lưu PDF.

### Liên hệ mua xe, tin xe cũ và phí sàn

- Từ thẻ xe, trang chi tiết hoặc giỏ hàng, chọn **Liên hệ mua xe** và gửi tên, số điện thoại. Không cần đăng nhập. Đại lý nhận yêu cầu tại **Khách hàng → Yêu cầu** cùng tên xe và giá khi gửi. Đây là yêu cầu gọi lại. Đặt đơn và giữ xe vẫn cần tài khoản.
- [Mua xe cũ](http://localhost:9999/market) cho phép tìm theo tên xe, khu vực và giá tối đa. Người mua có thể gọi số công khai trên tin đã duyệt. Giao dịch mua bán do hai bên thỏa thuận trực tiếp.
- [Đăng bán xe](http://localhost:9999/market?post=1) cần tài khoản đã kích hoạt và đồng ý trả phí sàn 2% khi bán thành công. Tin đăng phải qua **Quản lý → Duyệt bài**. Quản trị viên có thể cấp vai trò **Kiểm duyệt viên** trong **Nhân viên** để chỉ duyệt, từ chối hoặc ẩn tin.
- Sau khi bán, người đăng mở **Tin của tôi → Báo đã bán** và nhập giá chốt thực tế. Tin ngừng hiển thị. Phí 2% làm tròn đến đồng gần nhất, trừ vào phần người bán nhận. Quản lý hoặc quản trị viên kiểm tra, yêu cầu sửa giá nếu cần, và xác nhận trong **Chờ thu phí** sau khi đã thu tiền ngoài hệ thống. Phần mềm chỉ ghi nhận khoản phí, không tự trích tiền. Tổng quan tách phí đã thu trong kỳ và khoản còn chờ khỏi doanh thu đại lý.
- **Kho xe → Danh sách xe** cho phép chọn một xe, nhập giá gốc và mức giảm nguyên từ 0 đến 99%, sau đó nhấn **Cập nhật**. Nhập 0 để gỡ giảm giá. Giá đã giảm áp dụng cho xe trong kho, bao gồm ước tính, lịch sử giá và đặt hàng. Mã giảm giá hợp lệ tiếp tục áp dụng trên tổng đơn sau giảm.

### Phụ tùng, lịch xưởng và bài viết

- [Phụ tùng](http://localhost:9999/parts) hỗ trợ tìm kiếm không dấu, mã hàng, lọc nhóm, xem đơn giá và gửi yêu cầu đặt mua theo xe và số lượng. Tạm tính bằng đơn giá nhân số lượng. Đại lý xác nhận yêu cầu, hệ thống chưa thu tiền hoặc trừ kho phụ tùng.
- [Dịch vụ](http://localhost:9999/services) cho phép chọn hạng mục, ngày, chi nhánh và giờ tiếp nhận theo giờ Việt Nam. Một chi nhánh nhận một lịch xưởng mỗi khung giờ, độc lập với lịch lái thử. Lịch cần được nhân viên xác nhận. Đóng yêu cầu để giải phóng khung giờ.
- Khách có thể gửi yêu cầu mà không đăng nhập. Hãy lưu mã sau khi gửi. Lịch sử trong **Yêu cầu của tôi** chỉ hiển thị các yêu cầu gửi lúc đăng nhập.
- [Tin tức](http://localhost:9999/news) có trang đọc riêng và liên kết nguồn nếu có. Tại [Admin → Bài viết](http://localhost:9999/admin/ops/news), chọn trạng thái **Bản nháp** hoặc **Đăng công khai** rồi lưu. Ba bài mẫu mặc định ở dạng nháp. Trang chủ chỉ hiển thị tối đa ba bài đã xuất bản.
- Vào **Sản phẩm & bài viết** → [Phụ tùng](http://localhost:9999/admin/ops/parts) hoặc [Dịch vụ & nâng cấp](http://localhost:9999/admin/ops/services). Nhập giá nguyên dương theo đồng, ảnh JPG/PNG/WebP tối đa 500 KB, tên, nhóm và mô tả. Có thể thêm mã phụ tùng, dòng xe phù hợp và bản dịch. Giá và mã mẫu cần được kiểm tra trước khi dùng để bán hàng. Xem [nguồn ảnh minh họa](server/assets/workshop/credits.html). Nhân viên xử lý ở **Khách hàng → Yêu cầu** và **Lịch hẹn**.
- Dữ liệu minh họa nằm trong `server/api/libraryDefaults.js`. Chỉnh sửa hoặc ẩn mục mẫu sẽ lưu thay đổi vào collection `contents`. Không cần chạy lại lệnh khởi tạo MongoDB. Kiểm tra các hạng mục xưởng thực sự cung cấp trước khi mở nhận lịch công khai.

### Xem ngoại thất 360°

- Mở xe mẫu Mazda CX-5 và chọn **Xem 360°** trên ảnh. Dùng chuột, vuốt ngang, nhấn ← → hoặc kéo thanh trượt. Xe tự xoay khi tải xong nếu thiết bị không bật chế độ giảm chuyển động. Nhấn Esc để đóng.
- Trong **Kho xe → Hồ sơ xe và VIN → Ngoại thất 360°**, chọn 8–36 ảnh JPG, PNG hoặc WebP chụp quanh xe cùng một chiều, cùng độ cao và khoảng cách. Nên dùng 24 hoặc 36 góc cách đều nhau. Đặt tên 01, 02… và không lặp góc đầu ở cuối. Mỗi tệp tối đa 6 MB, tổng sau nén tối đa 6 MB. Dùng thanh trượt xem thử trước khi lưu.
- Bộ ảnh riêng được ưu tiên, lưu tách khỏi album và bảng màu. Nếu chưa có bộ riêng, một số xe mẫu dùng liên kết ảnh minh họa từ [Mazda Việt Nam](https://mazdamotors.vn/vehicles/mazda-cx-5) và [Honda Việt Nam](https://www.honda.com.vn/o-to/chi-tiet/19) trong `client-customer/src/components/spinSources.json`. Khi mở 360°, trình duyệt tải ảnh trực tiếp từ hãng và có thể dùng tới khoảng 41 MB. Xe đã qua sử dụng và xe bỏ đánh dấu mẫu chỉ dùng bộ ảnh do đại lý tải lên. Dùng ảnh có quyền sử dụng khi phát hành thương mại.

### Giao diện và dữ liệu xe

- Chọn biểu tượng trăng hoặc mặt trời để chuyển sáng tối. Nút EN hoặc VI đổi ngôn ngữ và tải lại trang. Hãy lưu biểu mẫu đang sửa trước khi đổi. Trình duyệt nhớ tùy chọn riêng theo địa chỉ và cổng. Nội dung do đại lý và khách hàng đăng được giữ nguyên.
- Mở **Xem chi tiết** để xem mô tả, thông số, giá, chi phí và đánh giá. Dấu * chỉ cấu hình tham khảo có liên kết đến nguồn của hãng. Tệp `server/utils/vehicleReferences.json` được tra theo tên mẫu. Tại **Kho xe → Hồ sơ xe và VIN**, nhập thông tin thực tế và mô tả cho mỗi ngôn ngữ để thay thế thông tin tham khảo.
- Thêm ảnh vào album rồi dùng **Bảng màu ngoại thất** để liên kết từng màu với ảnh đúng xe. Khách chọn màu trong trang xe hoặc lúc xác nhận đơn. Màu là nguyện vọng của khách. Nhân viên cần xác nhận màu thực tế trong kho.
- Khi cập nhật giá qua Admin, hệ thống lưu các lần thay đổi. Trang xe có biểu đồ từ lần thay đổi đầu tiên. Xe cũ chưa có mốc thời gian chỉ hiện giá đã ghi nhận. Để giữ lịch sử chính xác, hãy cập nhật giá qua Admin.
- Mở [so sánh](http://localhost:9999/compare), chọn hai hoặc ba xe và bật **Chỉ xem khác biệt**. Chỉ số được tô màu khi đủ dữ liệu và có chênh lệch. Các chỉ số so sánh theo từng hàng, không phải điểm tổng hợp.
- **Tổng quan** hiển thị số đơn, doanh thu, cơ cấu kho, yêu cầu, lịch lái thử và trạng thái đơn. Chọn kỳ 7, 30, 90 hoặc 365 ngày. Doanh thu tính theo ngày đặt với đơn đã giao và ngày xuất kho với xe bán trực tiếp. Số VIN trống và hàng chờ phản ánh hiện tại.

### TPV AI – Chuyên viên tư vấn ô tô

Nút **TPV AI** ở góc dưới bên phải dành cho cả khách chưa đăng nhập. Thử hỏi “Xe gia đình 5 người dưới 900 triệu”, sau đó hỏi “So sánh các xe trên”. Mở liên kết so sánh nhanh để xem các mẫu được gợi ý mà vẫn giữ danh sách cá nhân. Nút Gặp nhân viên mở luồng chat riêng và không chuyển tiếp hội thoại với trợ lý.

- Khi chưa có khóa, chế độ Tra cứu nội bộ dùng dữ liệu xe công khai từ MongoDB và hướng dẫn sử dụng website. Không cần trả phí OpenAI cho chế độ này.
- Muốn dùng [GPT-5.6 Luna](https://developers.openai.com/api/docs/models/gpt-5.6-luna), tạo khóa trong [OpenAI Platform](https://platform.openai.com/api-keys) thuộc dự án có quyền truy cập model. Chỉ điền vào dòng `OPENAI_API_KEY=` trong `server/.env`. Lưu tệp rồi đóng và mở lại khung chat. Nếu đã đặt biến môi trường ở cấp tiến trình, biến đó được ưu tiên và cần khởi động lại sau khi thay đổi. Không đưa khóa vào React hay Git.
- Mở PowerShell tại server và chạy `npm.cmd run ai:check` để kiểm tra quyền tra cứu model. Lệnh không tạo câu trả lời. Dùng thử một câu trong chat để kiểm tra việc sinh câu trả lời. [Chi phí API](https://developers.openai.com/api/docs/quickstart) tính theo dự án OpenAI. Hãy thiết lập hạn mức chi phí, theo dõi sử dụng và kiểm soát lưu lượng trước khi phát hành công khai.
- Backend gọi Responses API với `store: false`. Mỗi lượt chỉ gửi câu hỏi hiện tại và tối đa 40 mẫu từ dữ liệu công khai đã lọc. Không đưa thông tin khách, VIN, giá nhập hay lịch sử chat nhân viên vào ngữ cảnh. Không nhập thông tin cá nhân, mật khẩu hay mã xác nhận. Bộ lọc chỉ nhận diện được một số mẫu nhạy cảm. Tin nhắn trợ lý chỉ lưu tạm trên giao diện. Tải lại trang hoặc bấm nút xóa để bỏ hội thoại.
- Giới hạn chủ đề bằng bộ lọc, hướng dẫn hệ thống, định dạng đầu ra và kiểm tra kết quả. Giá trên thẻ xe lấy từ kho. Câu trả lời AI có thể sai. Nếu API gián đoạn, trợ lý quay về tra cứu nội bộ. Endpoint `POST /api/customer/assistant` giới hạn 500 ký tự, 12 lượt/IP/phút, 90 lượt/phút và 6 yêu cầu đồng thời trên mỗi tiến trình. Nếu triển khai nhiều máy, bổ sung giới hạn dùng chung ở gateway.

### Dịch vụ tùy chọn

- Đặt `EMAIL_USER` và `EMAIL_PASS` cho Gmail. Chạy `npm.cmd run email:check` trong server để kiểm tra SMTP mà không gửi thư. Mã đặt lại mật khẩu có hiệu lực 10 phút, tối đa 5 lần thử. Mật khẩu mới vô hiệu hóa phiên khách cũ.
- Để bật [Google Identity](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token), cấu hình nguồn JavaScript của website trong Google Cloud và đặt `GOOGLE_CLIENT_ID`. Không tự ghép tài khoản đã đăng ký bằng mật khẩu.
- Giữ xe tại quầy mặc định 15 phút, mức cọc mặc định 5.000.000 đồng, có thể đặt `HOLD_AMOUNT` trong server. Nhân viên chỉ xác nhận sau khi thực nhận. Hết hạn tự giải phóng theo thời gian truy vấn kho. Giữ xe và đặt hàng qua giỏ là hai quy trình độc lập.
- **Chỉ thử thanh toán trên database thử nghiệm**. Cổng [VNPay](https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html) và [MoMo](https://developers.momo.vn/v3/docs/payment/api/wallet/onetime/) chỉ trỏ đến sandbox. Đặt `PAYMENT_ORIGIN` bằng tên miền HTTPS công khai không có dấu / cuối. VNPay cần `VNP_TMN`, `VNP_SECRET` và IPN GET `/api/payments/vnpay`. MoMo cần `MOMO_PARTNER`, `MOMO_KEY`, `MOMO_SECRET` và IPN POST `/api/payments/momo`. QR chứa liên kết mở trang thử nghiệm. Kết quả chỉ cập nhật qua IPN có chữ ký khớp số tiền. Thanh toán muộn chuyển sang đối soát thủ công. Chưa có hoàn tiền tự động. Không dùng khóa production.
- Khởi động lại backend khi thay đổi cấu hình. Xem [chi tiết MongoDB](server/DATABASE.md). Chạy `npm.cmd test` trong server để thử bằng replica set tạm, hoặc `npm.cmd test -- --watchAll=false --runInBand` trong từng client.

## Project Structure

```
car-dealership/
├── server/          # Backend - Node.js + Express + MongoDB
├── client-customer/ # Frontend dành cho khách hàng
└── client-admin/    # Frontend dành cho quản trị viên
```

---

## ⚙️ Tech Stack

| Layer     | Technology                     |
|-----------|-------------------------------|
| Backend   | Node.js, Express.js            |
| Database  | MongoDB, Mongoose              |
| Auth      | JWT (JSON Web Token)           |
| Email     | NodeMailer                     |
| Frontend  | React.js                       |

---

## Getting Started

Chạy backend trước, mỗi ứng dụng trong một terminal riêng. Backend mặc định dùng
cổng **9999**; cả hai frontend chuyển yêu cầu `/api` tới `http://127.0.0.1:9999`.
Không trỏ proxy tới cổng của frontend vì có thể tạo vòng lặp gây lỗi HTTP 431.

Trên PowerShell, dùng `npm.cmd` thay cho `npm` nếu gặp lỗi execution policy.
Để giữ địa chỉ admin ở `http://localhost:3001/admin`, chạy trong `client-admin`:

```powershell
$env:PORT = '3001'
npm.cmd start
```

Sau khi đổi proxy trong `package.json`, dừng frontend bằng `Ctrl+C` rồi chạy lại.

### Chạy showroom và quản trị chung một cổng

Từ thư mục chứa README này, sau khi đã cài dependencies và cấu hình `server/.env`, chạy:

```powershell
npm.cmd --prefix client-customer run build
npm.cmd --prefix client-admin run build
npm.cmd --prefix server start
```

Mở [showroom](http://localhost:9999/) hoặc [trang quản trị](http://localhost:9999/admin).
Nếu backend cũ đang chạy, dừng nó trước khi khởi động phiên bản mới.
Đơn đặt xe lưu thông tin liên hệ và có trạng thái Pending để đại lý xác nhận.
Chức năng đăng ký cần cấu hình gửi email để khách nhận mã kích hoạt.

### Mua, bán và đổi ô tô

Ở trang chủ, chọn hãng hoặc nhập tên xe. Trang `/inventory` cho phép lọc hãng, kiểu dáng, nhiên liệu, số chỗ và giá tối đa. Khi chưa đăng nhập, danh sách yêu thích và so sánh được lưu trên trình duyệt. Khi đăng nhập, website hợp nhất chúng với tài khoản trên MongoDB. Chọn tối đa 3 xe để xem cạnh nhau tại `/compare`. Công cụ trả góp trên trang xe tính tiền trả đều theo tháng với lãi suất cố định do người dùng nhập.

Khách có thể gửi yêu cầu tại `/sell`, `/exchange`, `/drive` và `/consult`. Dữ liệu lưu tại collection `inquiries`. Nhân viên đăng nhập và mở `/admin/inquiries` để gọi lại, hẹn giờ hoặc đóng yêu cầu. Ngày lái thử do khách đề xuất cần được nhân viên xác nhận. Nút tư vấn mở biểu mẫu liên hệ, không gửi tin nhắn ra ngoài.

Ảnh banner từ [Mazda Việt Nam](https://mazdamotors.vn/), biểu tượng hãng từ [Simple Icons](https://simpleicons.org/), phông Be Vietnam Pro kèm giấy phép tại `client-customer/public/auto/OFL.txt`. Kiểm tra quyền sử dụng ảnh và logo trước khi phát hành thương mại.

Khách đã đăng nhập xem trạng thái yêu cầu ở [Yêu cầu của tôi](http://localhost:9999/requests). Yêu cầu gửi khi chưa đăng nhập chỉ hiển thị trong quản trị. Xem [cấu trúc MongoDB, API và cách kiểm thử](server/DATABASE.md).

### Kho xe TPV Auto

Database của showroom là `tpv_auto`. Trong `server/.env`, đặt `DB_DATABASE=tpv_auto` nếu URI chỉ trỏ tới cụm Atlas. Nếu URI có sẵn tên database, phần đường dẫn trong URI được ưu tiên. Khi đổi database, khởi động lại backend và đăng nhập lại.

Bộ dữ liệu ban đầu gồm 18 xe mẫu. Giá là số nguyên theo VNĐ, chỉ để minh họa. Trong trang quản trị, cập nhật giá, ảnh, hãng, nhiên liệu và số chỗ theo xe thực tế rồi bỏ chọn **Sample listing**. Ảnh minh họa lấy từ [Toyota Việt Nam](https://www.toyota.com.vn/danh-sach-xe), [Honda Việt Nam](https://www.honda.com.vn/o-to) và [Mazda Việt Nam](https://mazdamotors.vn/). Danh sách và nguồn ảnh nằm ở `server/scripts/showroom.json`.

Lệnh chuyển dữ liệu chỉ dùng một lần với cụm Atlas có hai database nguồn `shoppingOnline` và `test`. Không cần chạy khi khởi động web. Để kiểm tra trước, chạy `npm.cmd --prefix server run showroom:init`. Thêm `-- --apply` để khởi tạo `tpv_auto` khi đích trống. Lệnh lấy quản trị viên từ `shoppingOnline` và khách đã kích hoạt từ cả hai nguồn, bỏ qua mã kích hoạt, đơn hàng và giỏ cũ. Nếu có tài khoản trùng hoặc database đích đã có dữ liệu, lệnh sẽ dừng. Dữ liệu nguồn được giữ nguyên. Khi khởi tạo từ đầu, chạy bước chuyển sang phiên bản 2 trong `server/DATABASE.md` sau khi nhập dữ liệu và trước khi mở backend.

### Đưa xe đầu tiên vào showroom

Nếu database chưa có quản trị viên, chạy `npm.cmd --prefix server run admin:create` trong terminal. Nhập tên đăng nhập, mật khẩu và xác nhận tên database. Lệnh chỉ tạo quản trị viên đầu tiên khi bạn chọn `y`. Tài khoản MongoDB Atlas và tài khoản quản trị showroom dùng để đăng nhập hai hệ thống riêng.

Đăng nhập `/admin`, mở **Categories** để tạo danh mục, sau đó mở **Product** để thêm tên xe, giá VNĐ, danh mục và ảnh. Xe sẽ xuất hiện trong **Inventory**. Khách có thể đặt xe sau khi kích hoạt tài khoản qua email. Đại lý mở **Orders → View** để xem mã đơn và số liên hệ, rồi cập nhật trạng thái đơn.

### 1. Clone repository

```bash
git clone https://github.com/anhvu2409/car-dealership.git
cd car-dealership
```

### 2. Cài đặt & chạy Server

```bash
cd server
npm install
npm start
```

### 3. Cài đặt & chạy Client Customer

```bash
cd client-customer
npm install
npm start
```

### 4. Cài đặt & chạy Client Admin

```bash
cd client-admin
npm install
npm start
```

---

## Biến môi trường (Environment Variables)

Sao chép `server/.env.example` thành `server/.env`, rồi điền thông tin kết nối
MongoDB thật. File `.env` được Git bỏ qua. Có thể dùng URI đầy đủ:

```env
PORT=9999
MONGODB_URI=mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/DATABASE
```

Thay các phần USER, PASSWORD, CLUSTER và DATABASE bằng thông tin của bạn;
các ký tự đặc biệt trong tên đăng nhập/mật khẩu của URI cần được mã hóa URL.
Nếu URI Atlas chỉ có địa chỉ cluster (ví dụ kết thúc bằng `/?retryWrites=true`),
backend sẽ dùng `DB_DATABASE`. Nếu cả hai đều thiếu tên database, backend sẽ dừng và báo lỗi.
Hoặc để `MONGODB_URI` trống và điền đủ `DB_SERVER`, `DB_DATABASE`, `DB_USER`,
`DB_PASS` trong `.env`. Với cách này, `DB_SERVER` chỉ là hostname của cluster
và tên đăng nhập/mật khẩu được nhập nguyên bản, mã nguồn sẽ mã hóa giúp bạn.
Điền thêm `JWT_SECRET` để dùng chức năng đăng nhập; cấu hình email khi cần gửi thư.
Khởi động lại backend sau khi thay đổi `.env`.
Nếu đổi cổng backend, cần đổi proxy của cả hai frontend cho khớp.

---

### Kiểm tra Gmail gửi thư kích hoạt

Bật xác minh hai bước cho tài khoản gửi, tạo [mật khẩu ứng dụng Google](https://myaccount.google.com/apppasswords) và đặt `EMAIL_USER` cùng `EMAIL_PASS` của tài khoản đó trong `server/.env`. Chạy `npm.cmd --prefix server run email:check` để kiểm tra SMTP mà không gửi thư. Backend đọc lại cấu hình email từ file khi gửi thư. Nếu đã đặt biến email trong terminal, biến đó được ưu tiên.

Nếu đăng ký trước đó bị gián đoạn khi gửi thư, nhập lại đúng tên đăng nhập, email và mật khẩu tại `/register` để gửi lại mã. Mở `/activate` và nhập Customer ID cùng Activation token từ thư.

## Tính năng

### Khách hàng
- Xem danh sách xe
- Tìm kiếm theo tên, duyệt theo danh mục, lọc giá tối đa và sắp xếp theo giá tại `/inventory`
- Đăng ký / Đăng nhập tài khoản
- Giỏ hàng, đặt hàng và theo dõi trạng thái đơn

### Quản trị viên
- Quản lý danh sách xe (thêm, sửa, xóa)
- Quản lý đơn hàng
- Quản lý tài khoản khách hàng
- Xem doanh thu của các đơn đã giao trong mục Orders

---

## 👥 Thành viên nhóm

| Tên | Vai trò |
|-----|---------|
| Anh Vu | Fullstack Developer |

---
