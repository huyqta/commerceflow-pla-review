# 2. Luồng đặt hàng

[Mục lục](README.md) · Trước: [Kiến trúc tổng thể](01-context-and-architecture.md) · Tiếp: [Thiết kế thành phần](03-component-design.md)

## Luồng nghiệp vụ — mã mẫu

Sơ đồ bám theo `PlaceOrderUseCase`. Thời gian đi từ trên xuống dưới; `alt` tương đương các nhánh điều kiện.

![Sơ đồ 1 — 02-order-flow](images/02-order-flow-01.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
sequenceDiagram
    autonumber
    actor User as Người dùng
    participant Web as Web UI
    participant GW as API Gateway
    participant Order as PlaceOrderUseCase
    participant Catalog as Catalog
    participant Inventory as Inventory
    participant Payment as Payment simulator

    User->>Web: Chọn sản phẩm và đặt hàng
    Web->>GW: Gửi yêu cầu tạo đơn
    GW->>Order: Chuyển yêu cầu
    Order->>Catalog: Lấy sản phẩm và giá
    Catalog-->>Order: Thông tin sản phẩm
    Order->>Order: Tạo và lưu đơn PENDING
    Order->>Inventory: Yêu cầu giữ hàng
    alt Không đủ hàng
        Inventory-->>Order: Giữ hàng thất bại
        Order->>Order: Chuyển sang REJECTED
        Order-->>GW: Trả kết quả thất bại
    else Giữ hàng thành công
        Inventory-->>Order: Đã giữ hàng
        Order->>Payment: Yêu cầu thanh toán
        alt Thanh toán thành công
            Payment-->>Order: Thành công
            Order->>Order: Chuyển sang CONFIRMED
            Order-->>GW: Trả kết quả thành công
        else Thanh toán thất bại
            Payment-->>Order: Thất bại
            Order->>Order: Chuyển sang CANCELLED
            Order->>Inventory: Trả lại hàng đã giữ
            Order-->>GW: Trả kết quả thất bại
        end
    end
    GW-->>Web: HTTP response
    Web-->>User: Hiển thị kết quả
```

</details>

| Tình huống | Trạng thái đơn | Điều xảy ra với hàng |
|---|---|---|
| Đủ hàng, thanh toán thành công | `CONFIRMED` | Hàng đã được giữ |
| Không đủ hàng | `REJECTED` | Không tiếp tục thanh toán |
| Đã giữ hàng, thanh toán thất bại | `CANCELLED` | Gọi release để hoàn hàng |

Luồng mẫu gọi các port và chờ kết quả; không chứng minh luồng Pub/Sub bất đồng bộ chạy thật. Xem [place-order.ts](../apps/order-service/src/application/place-order.ts).

## Vòng đời đơn hàng

![Sơ đồ 2 — 02-order-flow](images/02-order-flow-02.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
stateDiagram-v2
    [*] --> PENDING: Tạo đơn
    PENDING --> CONFIRMED: Giữ hàng và thanh toán thành công
    PENDING --> REJECTED: Không đủ hàng
    PENDING --> CANCELLED: Thanh toán thất bại
    CONFIRMED --> [*]
    REJECTED --> [*]
    CANCELLED --> [*]
```

</details>

Ba trạng thái cuối không có chuyển tiếp tiếp theo trong mẫu. Nghiệp vụ hoàn tiền hoặc hủy đơn đã xác nhận cần được thiết kế thêm. Trước khi viết endpoint cập nhật trạng thái, hãy xác định các chuyển tiếp hợp lệ để tránh dữ liệu vô lý.
