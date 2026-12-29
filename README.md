# TPV Auto · Website bán xe và quản lý đại lý

TPV Auto kết nối khách đang tìm ô tô với nhân viên đại lý. Khách xem xe, so sánh giá, hẹn lái thử hoặc đặt xe. Nhân viên dùng trang quản trị để nhận yêu cầu, trả lời khách, kiểm tra kho và cập nhật đơn. Ví dụ, khi khách bấm **Liên hệ mua xe**, kết quả là một yêu cầu để nhân viên gọi lại. Khi khách đăng nhập và xác nhận đặt xe từ giỏ hàng, kết quả là một đơn hàng có giá và thông tin liên hệ tại thời điểm đặt.

## Ba phần của hệ thống

| Phần | Công nghệ | Vai trò |
| --- | --- | --- |
| [Giao diện khách hàng](client-customer/src/components/MainComponent.js) | React 19, React Router, Axios, Bootstrap và CSS | Hiển thị showroom và hồ sơ khách. React Router chọn màn hình theo URL. Axios gửi yêu cầu HTTP đến backend. |
| [Giao diện quản trị](client-admin/src/components) | React, React Router, Axios | Ứng dụng riêng tại `/admin/`. Nhân viên xử lý công việc theo quyền, từ trả lời tin nhắn đến quản lý VIN và đơn hàng. |
| [Backend](server/app.js) | Node.js, Express 4, Mongoose 8 | Nhận yêu cầu tại `/api/customer` và `/api/admin`, kiểm tra dữ liệu và quyền, thực hiện nghiệp vụ rồi trả kết quả cho giao diện. |
| [Cơ sở dữ liệu](server/DATABASE.md) | MongoDB | Lưu dữ liệu dùng chung cho hai giao diện. Mongoose định nghĩa cấu trúc dữ liệu và giúp backend đọc, ghi theo từng collection. |

**Ví dụ một tin nhắn đi qua cả ba phần.** Khách mở TPV AI, chọn **Gặp nhân viên**, đăng nhập nếu cần rồi gửi tin. Pop-up gọi `POST /api/customer/chat`. Backend xác định khách từ phiên đăng nhập và ghi vào collection `messages`. Nhân viên mở mục Tin nhắn trong Admin để trả lời. Khi pop-up đang mở và tab đang hiển thị, giao diện khách kiểm tra tin mới mỗi 5 giây. Nút **Tin nhắn** trong hồ sơ cũng mở pop-up. [Giao diện chat](client-customer/src/components/Assistant.js) · [API hội thoại](server/api/community.js)

## Những việc mỗi người có thể làm

| Người dùng | Công việc chính |
| --- | --- |
| Khách xem xe | Lọc kho theo hãng, giá và thông số. Xem ảnh, màu, lịch sử giá, ảnh 360° với xe có bộ ảnh phù hợp. So sánh tối đa ba xe, ước tính trả góp, gửi yêu cầu mua xe hoặc đăng ký lái thử. |
| Khách có tài khoản | Quản lý giỏ, đặt xe, theo dõi yêu cầu, giữ xe đủ điều kiện, nhận thông báo và nhắn với đại lý. Khách đã kích hoạt tài khoản có thể đăng bán xe cũ. |
| Nhân viên và kiểm duyệt viên | Nhân viên tư vấn xử lý yêu cầu, lịch và tin nhắn. Kiểm duyệt viên xét tin đăng trước khi tin xuất hiện ở chợ xe cũ. |
| Quản trị viên | Quản lý xe, VIN, giá và ưu đãi, đơn hàng, tài khoản, bài viết, phụ tùng và dịch vụ. Dashboard tổng hợp hoạt động theo kỳ và hỗ trợ xuất Excel. |

## Những quy tắc quan trọng khi đọc mã

- **Mẫu xe và chiếc xe cụ thể.** Một mục trong `products` mô tả mẫu xe đang bán. Khi đại lý nhập từng chiếc, mỗi VIN có một bản ghi trong `units` liên kết với mẫu đó. Với mẫu quản lý theo VIN, backend phải giữ đủ số chiếc khi tạo đơn. Giao thành công sẽ xuất kho, hủy đơn sẽ giải phóng VIN. MongoDB replica set hỗ trợ giao dịch để các thay đổi liên quan cùng thành công hoặc cùng được hủy. [Xử lý kho](server/api/stock.js)
- **Giỏ hàng và giá chốt.** Giỏ lưu xe và số lượng. Backend lấy giá từ kho khi xử lý đơn. Đơn lưu lại giá tại thời điểm đặt để việc chỉnh giá sau này vẫn cho phép tra cứu giao dịch cũ. [Mô hình dữ liệu](server/DATABASE.md)
- **Kho đại lý và chợ xe cũ.** Xe của đại lý đi qua quy trình kho và đơn hàng. Xe cá nhân đi qua đăng tin, kiểm duyệt, báo đã bán và đối soát. Ví dụ, nếu người bán báo giá chốt 500 triệu đồng, phí sàn 2% là 10 triệu đồng và phần người bán nhận là 490 triệu đồng. Nhân viên ghi nhận khi đã thu phí.
- **Tư vấn AI và tư vấn viên.** TPV AI tra cứu kho công khai và có thể dùng dịch vụ AI khi backend được cấu hình. Hội thoại với nhân viên có lịch sử riêng gắn với tài khoản. Khóa API được cấu hình ở server. [API trợ lý](server/api/assistant.js)
- **Đăng nhập và phân quyền.** Backend dùng bcrypt để xử lý mật khẩu và JWT để nhận diện phiên đăng nhập. Khi cần hiểu ai được phép sửa kho hay xử lý tin nhắn, hãy xem kiểm tra quyền của endpoint tương ứng. Menu Admin chỉ là phần người dùng nhìn thấy.

## Chạy trên máy

Dùng Node.js 22 và MongoDB Atlas hoặc MongoDB chạy dưới dạng replica set. Trên máy đã cấu hình dự án, dùng lại `server/.env`. Khi cài trên máy mới, tạo tệp này với `MONGODB_URI` trỏ tới database của đại lý và `JWT_SECRET`. Dự án dùng tên database `tpv_auto`. Nếu URI chỉ chứa hostname của cluster, đặt thêm `DB_DATABASE`. Xem cấu hình kết nối trong [hướng dẫn MongoDB](server/DATABASE.md).

Từ thư mục chứa README, chạy các lệnh sau trong PowerShell cho lần cài đầu tiên.

```powershell
npm.cmd --prefix client-customer ci
npm.cmd --prefix client-admin ci
npm.cmd --prefix server ci
npm.cmd --prefix client-customer run build
npm.cmd --prefix client-admin run build
npm.cmd --prefix server start
```

Express phục vụ cả hai bản build. Mở [trang khách](http://localhost:9999/home) hoặc [trang quản trị](http://localhost:9999/admin/). Lần sau chỉ cần lệnh cuối để khởi động. Sau khi sửa React, chạy lại lệnh build của giao diện vừa sửa. Để xem thay đổi khi đang viết mã, chạy `npm.cmd start` trong thư mục client tương ứng ở terminal riêng và giữ backend chạy ở cổng 9999.

## Đi theo một chức năng trong mã nguồn

Hãy bắt đầu bằng nút **Liên hệ mua xe**. Mở [VehicleGrid.js](client-customer/src/components/VehicleGrid.js) để xem khách bắt đầu từ thẻ xe thế nào, rồi mở [Inquiry.js](client-customer/src/components/Inquiry.js) để xem biểu mẫu gửi dữ liệu gì. Sang [inquiries.js](server/api/inquiries.js) để theo dõi cách backend tiếp nhận yêu cầu. Cuối cùng, mở mục **Yêu cầu** trong Admin để xem công việc nhân viên nhận được. Cách đọc này cũng áp dụng cho phụ tùng, dịch vụ và bài viết qua [giao diện danh mục](client-customer/src/components/Workshop.js) và [API danh mục](server/api/library.js).

## Hướng dẫn sử dụng theo chức năng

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

## 👥 Thành viên nhóm

| Tên | Vai trò |
|-----|---------|
| Anh Vu | Fullstack Developer |

---
