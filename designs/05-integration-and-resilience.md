# 5. Tích hợp và khả năng chịu lỗi

[Mục lục](README.md) · Trước: [Dữ liệu](04-data-design.md) · Tiếp: [Triển khai và vận hành](06-deployment-and-operations.md)

Khi service chạy độc lập, mạng hoặc service đích có thể lỗi giữa chừng. Thiết kế phải tính tới các bước đã hoàn thành, thông điệp gửi lại và khả năng khôi phục.

## Saga và bù trừ — mã mô phỏng

![Sơ đồ 1 — 05-integration-and-resilience](images/05-integration-and-resilience-01.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart LR
    Create["Tạo đơn<br/>PENDING"] --> Reserve["Giữ hàng"]
    Reserve -->|"Thành công"| Pay["Thanh toán"]
    Pay -->|"Thành công"| Confirm["Xác nhận đơn"]
    Pay -->|"Thất bại"| Release["Bù trừ: trả hàng"] --> Cancel["Hủy đơn"]
```

</details>

Saga chia quy trình thành các bước; khi bước sau thất bại, hành động bù trừ xử lý tác động của bước trước. [OrderSagaOrchestrator](../apps/order-service/src/application/order-saga.ts) lưu state trong `Map` in-memory, nên không duy trì state sau khi process khởi động lại. [Luồng đặt hàng](02-order-flow.md) mô tả thứ tự cụ thể của use case mẫu.

## Outbox, inbox và retry — mục tiêu thiết kế

![Sơ đồ 2 — 05-integration-and-resilience](images/05-integration-and-resilience-02.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart LR
    subgraph Producer["Service phát"]
        Order["Cập nhật Order"] -->|"Cùng transaction trong thiết kế"| Outbox[("Outbox event")]
        Outbox --> Worker["Outbox publisher"]
    end
    Worker -->|"Publish / retry"| Broker["Event bus / broker"]
    subgraph Consumer["Service nhận"]
        Inbox[("Inbox: event đã xử lý")] --> Handler["Business handler"]
        Inbox -->|"Trùng eventId"| Skip["Bỏ qua bản trùng"]
    end
    Broker -->|"Có thể giao lại"| Inbox
```

</details>

- **Outbox:** lưu ý định phát sự kiện cùng thay đổi dữ liệu, để có thể gửi lại khi broker lỗi.
- **Retry / backoff:** thử lại lỗi tạm thời, có giới hạn và khoảng chờ.
- **Inbox / idempotency:** nhận biết event đã xử lý để hạn chế side effect lặp.
- **Dead-letter queue:** giữ thông điệp không xử lý được để điều tra hoặc phát lại.

[Outbox/inbox](../apps/order-service/src/infrastructure/outbox-publisher.ts) và [retry/DLQ](../packages/messaging/src/resilience.ts) là mô phỏng in-memory. Inbox mẫu đánh dấu trước khi chạy handler; hệ thống thật cần thiết kế transaction giữa ghi inbox và side effect để không bỏ mất xử lý nếu handler lỗi. `GcpPubSubAdapter` trong [event-bus.ts](../packages/messaging/src/event-bus.ts) có phần khung nhưng subscription chưa hiện thực đầy đủ.
