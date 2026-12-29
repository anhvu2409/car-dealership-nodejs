// Editable demonstration prices in VND. Changing a price in Admin overrides the default.
const prices = {
  '0101': 250000, '0102': 380000, '0103': 1890000,
  '0104': 1250000, '0105': 1650000, '0106': 3200000,
  '0201': 350000, '0202': 2800000, '0203': 850000,
  '0204': 5500000, '0205': 250000,
};
function item(key, kind, art, topic, topicEn, title, titleEn, body, bodyEn) {
  const item = { key, kind, art, topic, topicEn, title, titleEn, body, bodyEn };
  if (kind === 'part') item.sku = 'TPV-' + key;
  if (prices[key]) item.price = prices[key];
  return item;
}
module.exports = [
  item('0101', 'part', 'filter', 'Bảo dưỡng', 'Maintenance', 'Lọc gió điều hòa', 'Cabin air filter',
    'Lọc gió cho khoang hành khách. Cho biết đời xe và phiên bản để đại lý đối chiếu kích thước và loại lọc.',
    'A filter for the cabin ventilation system. Include your model year and trim so the dealer can check the type and dimensions.'),
  item('0102', 'part', 'wiper', 'Ngoại thất', 'Exterior', 'Bộ gạt mưa trước', 'Front wiper blades',
    'Bộ gạt bên lái và bên phụ. Ghi rõ dòng xe để đối chiếu chiều dài và kiểu ngàm của từng bên.',
    'A pair of front blades. Share your model so the team can match lengths and connectors for each side.'),
  item('0103', 'part', 'camera', 'Điện tử', 'Electronics', 'Camera hành trình', 'Dash camera',
    'Chọn ghi hình phía trước hoặc cả trước và sau. Giá mẫu áp dụng cho một camera trước, chưa gồm thẻ nhớ và công lắp.',
    'Choose a front or dual camera. The sample price covers one front camera, excluding storage and installation.'),
  item('0104', 'part', 'mat', 'Nội thất', 'Interior', 'Thảm lót sàn theo xe', 'Fitted floor mats',
    'Bộ thảm theo sơ đồ ghế của từng phiên bản. Cho biết số hàng ghế, màu và chất liệu bạn muốn.',
    'Mats matched to your seating layout. Specify the number of rows, colour and material.'),
  item('0105', 'part', 'battery', 'Điện tử', 'Electronics', 'Ắc quy khởi động', 'Starter battery',
    'Cung cấp dòng xe, năm sản xuất và phiên bản động cơ để kỹ thuật viên kiểm tra quy cách phù hợp.',
    'Provide the model, year and engine version so a technician can verify compatibility.'),
  item('0106', 'part', 'wheel', 'Ngoại thất', 'Exterior', 'Mâm hợp kim (1 chiếc)', 'Alloy wheel (single)',
    'Gửi kích thước mâm đang sử dụng và kiểu dáng yêu thích. Đại lý xác nhận quy cách trước khi báo giá.',
    'Include current wheel size and desired style. The dealer checks fitment before issuing a quote.'),
  item('0201', 'service', 'tools', 'Sửa chữa', 'Repair', 'Kiểm tra và chẩn đoán lỗi', 'Vehicle diagnostics',
    'Mô tả hiện tượng, thời điểm xuất hiện và lịch sử sửa gần nhất. Giá gồm công kiểm tra ban đầu. Chi phí sửa chữa và phụ tùng thay thế được xác nhận riêng trước khi thực hiện.',
    'Describe the issue, when it occurs and recent work. The listed fee covers the initial inspection. Repair and parts costs are confirmed separately.'),
  item('0202', 'service', 'parking', 'Nâng cấp', 'Upgrades', 'Lắp camera và cảm biến', 'Camera and sensor fitting',
    'Tư vấn vị trí, khả năng tương thích với màn hình hiện có và chi phí lắp đặt. Ghi rõ nếu bạn đã có sẵn thiết bị.',
    'Discuss placement, compatibility with your existing display and fitting costs. Tell us if you already have the device.'),
  item('0203', 'service', 'oil', 'Bảo dưỡng', 'Maintenance', 'Bảo dưỡng định kỳ', 'Scheduled maintenance',
    'Mang theo lịch sử bảo dưỡng nếu có. Kỹ thuật viên sẽ đối chiếu số km và lịch theo xe để lập danh sách công việc và báo giá.',
    'Bring your service history if available. A technician will review mileage and the vehicle service schedule before preparing a quote.'),
  item('0204', 'service', 'audio', 'Nâng cấp', 'Upgrades', 'Nâng cấp âm thanh', 'Audio upgrades',
    'Trao đổi về nguồn phát, hệ loa nguyên bản và trải nghiệm nghe mong muốn. Xưởng đề xuất phương án theo ngân sách của bạn.',
    'Discuss your audio source, current speakers and listening preferences. The team will suggest options within your budget.'),
  item('0205', 'service', 'ac', 'Sửa chữa', 'Repair', 'Kiểm tra hệ thống điều hòa', 'Air conditioning inspection',
    'Đặt lịch kiểm tra khi điều hòa hoạt động khác thường. Ghi chú các chế độ đã dùng và tình trạng luồng gió để xưởng chuẩn bị tiếp nhận.',
    'Book an inspection for changes in air conditioning performance. Include the selected settings and airflow symptoms.'),
  item('0301', 'news', 'drive-0', 'Chọn xe', 'Buying guide', 'Chọn xe gia đình từ một tuần đi lại', 'Choose a car around your weekly routine',
    'Trước khi mở bảng thông số, hãy ghi lại những chuyến đi trong một tuần gần nhất. Có bao nhiêu người trên xe mỗi sáng? Cuối tuần bạn chở xe đẩy, vali hay đồ thể thao?\n\nĐo chỗ đỗ thường dùng và ghi lại khoảng trống cần để mở cửa. Khi xem xe, thử xếp món đồ cồng kềnh nhất vào cốp khi hàng ghế sau vẫn đang mở. Thử cả việc lên xuống xe của từng người trong gia đình.\n\nCuối cùng, đưa hai mẫu phù hợp vào mục So sánh của TPV Auto. Chọn một cung đường lái thử gần giống đường đi làm để đánh giá tầm nhìn, độ ồn và cảm giác ngồi ở hàng ghế sau.',
    'Before comparing specs, list your trips from the past week. Who rides with you in the morning? Do you carry a stroller, luggage or sports equipment on weekends?\n\nMeasure your usual parking spot and the clearance needed to open the doors. Try loading your largest item with the back seats upright and let everyone try getting in and out.\n\nShortlist two cars in TPV Auto Compare. On a familiar route, assess visibility, cabin noise and rear seat comfort.'),
  item('0302', 'news', 'drive-1', 'Kinh nghiệm', 'Ownership', 'Hỏi giá phụ tùng sao cho đúng phiên bản?', 'How to request the right part for your car',
    'Hai xe cùng tên có thể dùng các cụm phụ tùng khác nhau. Một yêu cầu hữu ích bắt đầu bằng tên xe, năm sản xuất và phiên bản cụ thể.\n\nChẳng hạn, khi cần thay gạt mưa, hãy cho biết bạn cần bên lái, bên phụ hay cả bộ. Nếu còn hộp của lần thay trước, ghi lại mã sản phẩm để đại lý đối chiếu.\n\nKhi nhận báo giá, hỏi rõ số lượng, đơn vị tính, tiền công và điều kiện đổi trả. Bạn có thể ghi tất cả các câu hỏi này trong mục Ghi chú ở trang phụ tùng.',
    'Cars with the same model name may use different parts. Start with the model, year and exact trim.\n\nFor wipers, specify the driver side, passenger side or a pair. If you still have the old packaging, include the part number.\n\nCheck quantities, units, labour and return terms. Add your questions to the Notes field on the parts page.'),
  item('0303', 'news', 'drive-2', 'Kinh nghiệm', 'Ownership', 'Chuẩn bị gì trước buổi hẹn tại xưởng?', 'Getting ready for a workshop visit',
    'Một bản ghi ngắn giúp bạn trình bày yêu cầu rõ hơn. Hãy ghi thời điểm bạn nhận thấy thay đổi, tần suất và điều kiện thường gặp.\n\nChuẩn bị hóa đơn hoặc danh sách những hạng mục đã làm gần đây. Với nhu cầu nâng cấp, ghi thêm thiết bị đang dùng và khoảng chi phí mong muốn.\n\nChọn lịch tiếp nhận trên trang Dịch vụ và lưu mã yêu cầu. Trước khi đến, đợi nhân viên xác nhận giờ hẹn. Khi giao xe, thống nhất đầu mối liên hệ nếu cần duyệt thêm chi phí.',
    'Write down when you noticed the change, how often it occurs and under what conditions.\n\nBring recent invoices or a list of completed work. For upgrades, note current equipment and a budget range.\n\nChoose a slot on the Services page and save your request code. Wait for staff confirmation before visiting and agree on who can approve extra work.'),
];
