# 4. Thiết kế dữ liệu

[Mục lục](README.md) · Trước: [Thành phần](03-component-design.md) · Tiếp: [Tích hợp và khả năng chịu lỗi](05-integration-and-resilience.md)

## Mô hình dữ liệu Ordering

Sơ đồ phản ánh các model trong Prisma schema, không khẳng định ứng dụng hiện đã lưu mọi dữ liệu qua Prisma.

![Sơ đồ 1 — 04-data-design](images/04-data-design-01.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
erDiagram
    ORDER ||--o{ ORDER_ITEM : "có nhiều dòng"
    ORDER {
        string id PK
        string orderNumber UK
        string customerId
        string status
        decimal totalAmount
        string currency
        string idempotencyKey UK
        string correlationId
    }
    ORDER_ITEM {
        string id PK
        string orderId FK
        string productId
        int quantity
        decimal unitPrice
        decimal subtotal
    }
    OUTBOX_EVENT {
        string id PK
        string aggregateId
        string eventType
        json payload
        string status
        int retryCount
        string correlationId
    }
```

</details>

- Một order có nhiều dòng hàng; quy tắc domain yêu cầu đơn mới có ít nhất một dòng.
- Mỗi dòng lưu sản phẩm, số lượng và giá tại thời điểm đặt hàng.
- Outbox lưu sự kiện cần xuất bản. `aggregateId` liên hệ logic với aggregate, nhưng schema không khai báo khóa ngoại cho quan hệ này.
- `idempotencyKey` hỗ trợ nhận biết yêu cầu lặp; `correlationId` hỗ trợ liên kết các log và sự kiện của cùng luồng.

Nguồn: [schema.prisma](../apps/order-service/prisma/schema.prisma). Database-per-service là định hướng sở hữu dữ liệu; Terraform hiện chỉ khai báo một Cloud SQL instance và `order_db`, chưa tạo database riêng đầy đủ cho mọi service.
