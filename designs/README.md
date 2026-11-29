# CommerceFlow: bản đồ thiết kế

Bộ tài liệu này dẫn người đọc từ bài toán kinh doanh đến kiến trúc, luồng xử lý, dữ liệu và triển khai. Các sơ đồ được nhúng dưới dạng SVG trong thư mục [images](images/); mã Mermaid nằm trong mục có thể mở bên dưới mỗi hình để chỉnh sửa.

## Thứ tự đọc đề xuất

| Bước | Tài liệu | Câu hỏi chính |
|---|---|---|
| 1 | [Bối cảnh và kiến trúc tổng thể](01-context-and-architecture.md) | Ứng dụng phục vụ ai và gồm những phần nào? |
| 2 | [Luồng đặt hàng](02-order-flow.md) | Khi đặt hàng thành công hoặc thất bại, chuyện gì xảy ra? |
| 3 | [Thiết kế thành phần](03-component-design.md) | Bên trong từng thành phần có những trách nhiệm nào? |
| 4 | [Thiết kế dữ liệu](04-data-design.md) | Đơn hàng và sự kiện được biểu diễn như thế nào? |
| 5 | [Tích hợp và khả năng chịu lỗi](05-integration-and-resilience.md) | Service giao tiếp và phục hồi khi có lỗi ra sao? |
| 6 | [Triển khai và vận hành](06-deployment-and-operations.md) | Hệ thống chạy và được theo dõi như thế nào? |
| 7 | [Pattern và lộ trình đọc mã](07-patterns-and-learning.md) | Chọn pattern để giải quyết vấn đề nào và học mã theo thứ tự nào? |

## Quy ước trạng thái

- **Mã mẫu:** có mã hoặc cấu hình trong repository; nhiều adapter dùng in-memory và các hành vi phân tán được mô phỏng.
- **Thiết kế đích:** mô tả hướng triển khai dự kiến, không phải khẳng định hệ thống đang chạy theo hình.
- **Khai báo hạ tầng:** có Terraform hoặc manifest, chưa đồng nghĩa tài nguyên đã được tạo hay kiểm chứng trên cloud.

Theo [README dự án](../README.md), Google Cloud chưa được provision; package chưa có Cloud Run deployment hoặc GKE live cluster. [Báo cáo review](../docs/review-report.md) ghi các giới hạn kiểm chứng; một số tài liệu tiến độ đưa ra tuyên bố mạnh hơn, vì vậy cần đối chiếu mã và bằng chứng trước khi coi tính năng đã hoàn tất.

## Cách bảo trì

Khi thay đổi kiến trúc, cập nhật sơ đồ liên quan, nhãn trạng thái, đường dẫn mã và giới hạn kiểm chứng. Sơ đồ mô tả **trách nhiệm và luồng**, không thay thế test hay bằng chứng triển khai. Các sơ đồ trong bộ này là tài liệu học tập dựa trên repository, không phải kết quả kiểm thử mới.

Mã nguồn Mermaid đã trích xuất cũng nằm trong `images/sources/`. Sau khi sửa sơ đồ trong Markdown, chạy `node designs/render-diagrams.mjs extract`, sau đó kết xuất tệp `.mmd` tương ứng bằng Mermaid CLI thành SVG cùng tên trong `images/`. Cấu hình Chrome mẫu trong `puppeteer-config.json` có thể cần điều chỉnh theo máy. Chỉ dùng lệnh `embed` cho tài liệu chưa được nhúng hình.
