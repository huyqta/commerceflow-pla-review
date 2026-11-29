# 7. Pattern và lộ trình đọc mã

[Mục lục](README.md) · Trước: [Triển khai và vận hành](06-deployment-and-operations.md)

## Chọn pattern theo vấn đề

![Sơ đồ 1 — 07-patterns-and-learning](images/07-patterns-and-learning-01.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart TB
    Problem1["Logic nghiệp vụ phụ thuộc database"] --> P1["Repository + Ports / Adapters"]
    Problem2["Đơn có nhiều trạng thái"] --> P2["Aggregate + State machine"]
    Problem3["Nhiều service cùng xử lý đơn"] --> P3["Saga + Compensation"]
    Problem4["Lưu DB xong nhưng gửi event lỗi"] --> P4["Transactional Outbox"]
    Problem5["Event được giao nhiều lần"] --> P5["Inbox + Idempotency"]
    Problem6["Lỗi tạm thời từ service khác"] --> P6["Retry + Backoff + DLQ"]
    Problem7["Khó tìm lỗi qua nhiều service"] --> P7["Correlation ID + Observability"]
    Problem8["Cần tách hệ thống dần"] --> P8["Modular monolith + Strangler Fig"]
```

</details>

Hãy bắt đầu bằng vấn đề cần giải quyết, rồi mới chọn pattern. Không phải ứng dụng nào cũng cần tất cả các pattern này.

## Một ví dụ về các pattern phối hợp

![Sơ đồ 2 — 07-patterns-and-learning](images/07-patterns-and-learning-02.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart LR
    A["CreateOrderCommand"] --> B["CreateOrderUseCase"]
    B --> C["Order.create: factory"] --> D["Order aggregate"]
    D --> E["Quantity và Money"]
    B --> F["OrderRepository: port"] --> G["In-memory adapter"]
    D --> H["Domain event"]
```

</details>

| Pattern / cách tổ chức | Ví dụ | Mục đích và giới hạn |
|---|---|---|
| Repository | [order-repository.ts](../apps/order-service/src/application/ports/order-repository.ts) | Tách logic nghiệp vụ khỏi cách lưu; adapter mẫu in-memory. |
| Adapter / Ports and Adapters | [event-bus.ts](../packages/messaging/src/event-bus.ts) | Phụ thuộc interface thay vì công nghệ; GCP adapter chưa hoàn chỉnh. |
| Constructor injection | [create-order.ts](../apps/order-service/src/application/use-cases/create-order.ts) | Truyền dependency để thay thế và kiểm thử. |
| Factory | [order.aggregate.ts](../apps/order-service/src/domain/order.aggregate.ts) | `Order.create` tập trung khởi tạo và bảo vệ invariant. |
| Observer / publish-subscribe | [event-bus.ts](../packages/messaging/src/event-bus.ts) | Nhiều handler có thể đăng ký cùng topic trong mô phỏng local. |
| Wrapper kiểu decorator | [outbox-publisher.ts](../apps/order-service/src/infrastructure/outbox-publisher.ts) | Bọc handler với kiểm tra trùng; inbox mẫu chưa bảo đảm tính nguyên tử với side effect. |
| Aggregate, value object, domain event | [order.aggregate.ts](../apps/order-service/src/domain/order.aggregate.ts) | Bảo vệ quy tắc và biểu diễn thay đổi nghiệp vụ. |
| State machine | [place-order.ts](../apps/order-service/src/application/place-order.ts) | Ràng buộc chuyển trạng thái hợp lệ. |
| CQRS cơ bản | [create-order.ts](../apps/order-service/src/application/use-cases/create-order.ts) | Tách command và query handler; vẫn dùng cùng repository. |
| Unit of Work | [create-order.ts](../apps/order-service/src/application/use-cases/create-order.ts) | Minh họa ranh giới giao dịch; bản in-memory không tự hoàn tác dữ liệu repository. |
| DTO / versioned contract | [order.ts](../packages/contracts/src/order.ts) | Định nghĩa dữ liệu trao đổi và hỗ trợ quản lý tương thích. |

## Lộ trình đọc cho junior

| Bước | Câu hỏi | Tệp |
|---|---|---|
| 1 | Hệ thống cần làm gì? | [requirements.md](../docs/requirements.md) |
| 2 | Đơn hàng gồm gì và có quy tắc nào? | [order.aggregate.ts](../apps/order-service/src/domain/order.aggregate.ts) |
| 3 | Một đơn được xử lý theo những bước nào? | [place-order.ts](../apps/order-service/src/application/place-order.ts) |
| 4 | Repository tách lưu trữ như thế nào? | [order-repository.ts](../apps/order-service/src/application/ports/order-repository.ts) |
| 5 | Inventory giữ và trả hàng thế nào? | [reserve-stock.ts](../apps/inventory-service/src/application/reserve-stock.ts) |
| 6 | Event và lỗi khi tách service được xử lý thế nào? | [event-bus.ts](../packages/messaging/src/event-bus.ts), [order-saga.ts](../apps/order-service/src/application/order-saga.ts) |
| 7 | Hạ tầng dự kiến được khai báo ra sao? | [main.tf](../infra/terraform/environments/lab/main.tf), [deployment.yaml](../infra/kubernetes/base/deployment.yaml) |
| 8 | Cái gì đã được kiểm chứng? | [review-report.md](../docs/review-report.md) |

Khi thiết kế ứng dụng khác, hãy đi từ bài toán → trách nhiệm → luồng chính và lỗi → quy tắc dữ liệu → ranh giới thành phần → lưu/truyền dữ liệu → triển khai và quan sát.
