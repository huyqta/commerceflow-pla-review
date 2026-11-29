# 1. Bối cảnh và kiến trúc tổng thể

[Mục lục](README.md) · Tiếp: [Luồng đặt hàng](02-order-flow.md)

## Bài toán và người dùng

CommerceFlow mô phỏng hệ thống quản lý bán hàng: người dùng xem sản phẩm, theo dõi tồn kho và tạo đơn. Admin, staff và viewer có thể có quyền khác nhau.

![Sơ đồ 1 — 01-context-and-architecture](images/01-context-and-architecture-01.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart LR
    U["Người dùng<br/>Admin / Staff / Viewer"]
    subgraph CF["CommerceFlow"]
        C["Catalog<br/>Sản phẩm và giá"]
        I["Inventory<br/>Tồn kho"]
        O["Ordering<br/>Đơn hàng"]
        P["Payment<br/>Thanh toán mô phỏng"]
    end
    U --> C
    U --> I
    U --> O
    O -->|"Kiểm tra sản phẩm"| C
    O -->|"Giữ / trả hàng"| I
    O -->|"Yêu cầu thanh toán"| P
```

</details>

Mũi tên thể hiện một thành phần cần chức năng của thành phần khác. Bốn khối nghiệp vụ còn được gọi là **bounded contexts**: mỗi khối chịu trách nhiệm cho một phần nghiệp vụ riêng.

| Thành phần | Câu hỏi nó trả lời |
|---|---|
| Catalog | Sản phẩm nào đang bán? Tên và giá là gì? |
| Inventory | Còn bao nhiêu hàng? Có giữ được số lượng yêu cầu không? |
| Ordering | Đơn gồm những gì? Đơn đang ở trạng thái nào? |
| Payment | Thanh toán thành công hay thất bại? |

## High-level design — thiết kế đích

![Sơ đồ 2 — 01-context-and-architecture](images/01-context-and-architecture-02.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart TB
    User["Người dùng"] --> Web["Web UI"] --> GW["API Gateway<br/>Xác thực và định tuyến"]
    subgraph Services["Các service nghiệp vụ dự kiến"]
        Catalog["Catalog Service"]
        Order["Order Service<br/>Điều phối đơn hàng"]
        Inventory["Inventory Service"]
        Payment["Payment Service / simulator"]
    end
    GW --> Catalog
    GW --> Order
    GW --> Inventory
    Order -->|"Tra cứu / command"| Catalog
    Order -->|"Reserve / release"| Inventory
    Order -->|"Yêu cầu thanh toán"| Payment
    Order -. "Integration events" .-> Bus["Event bus / Pub/Sub"]
    Bus -. "Phân phối events" .-> Inventory
    Bus -. "Phân phối events" .-> Payment
    Catalog --> CDB[("Dữ liệu Catalog")]
    Order --> ODB[("Dữ liệu Ordering")]
    Inventory --> IDB[("Dữ liệu Inventory")]
    Payment --> PDB[("Dữ liệu Payment")]
```

</details>

Đây là sơ đồ trách nhiệm đích. Các đường gọi trực tiếp và event là các cách tích hợp trong thiết kế; chưa có bằng chứng toàn bộ chúng cùng chạy như một hệ phân tán. Gateway cung cấp điểm vào chung, nhưng cần thiết kế để tránh trở thành nút nghẽn.

## Lộ trình kiến trúc

![Sơ đồ 3 — 01-context-and-architecture](images/01-context-and-architecture-03.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart LR
    A["1. Modular monolith<br/>Các module trong một ứng dụng"]
    B["2. Tách từng service<br/>Catalog / Inventory"]
    C["3. Cloud-native<br/>Service, broker và dữ liệu riêng"]
    A -->|"Xác định ranh giới và kiểm thử"| B
    B -->|"Tích hợp và triển khai độc lập"| C
```

</details>

Dự án có module ghép trong gateway và HTTP server riêng mẫu cho Catalog/Inventory; điều đó chưa chứng minh chuyển đổi hoàn tất. Xem [kiến trúc](../docs/architecture.md), [kế hoạch bóc tách](../docs/ddd/extraction-plan.md) và [ADR-001](../docs/adr/ADR-001.md).
