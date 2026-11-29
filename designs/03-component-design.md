# 3. Thiết kế thành phần

[Mục lục](README.md) · Trước: [Luồng đặt hàng](02-order-flow.md) · Tiếp: [Dữ liệu](04-data-design.md)

## Các lớp bên trong service

![Sơ đồ 1 — 03-component-design](images/03-component-design-01.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart TB
    Client["Web / API client"]
    subgraph Presentation["1. Presentation"]
        Controller["Controller<br/>Nhận request, trả response"]
    end
    subgraph Application["2. Application"]
        UseCase["Use case<br/>Điều phối công việc"]
        Ports["Ports / interfaces"]
    end
    subgraph Domain["3. Domain"]
        Aggregate["Order aggregate<br/>Quy tắc và trạng thái"]
        Values["Value objects<br/>Money, Quantity"]
        Events["Domain events"]
    end
    subgraph Infrastructure["4. Infrastructure"]
        Repo["Repository adapter"]
        Bus["Event bus adapter"]
        Other["Catalog / Inventory / Payment adapters"]
    end
    Client --> Controller --> UseCase --> Aggregate
    Aggregate --> Values
    Aggregate --> Events
    UseCase --> Ports
    Repo -. "Hiện thực" .-> Ports
    Bus -. "Hiện thực" .-> Ports
    Other -. "Hiện thực" .-> Ports
```

</details>

Presentation nhận dữ liệu bên ngoài; Application điều phối các bước; Domain bảo vệ quy tắc; Infrastructure cung cấp cách lưu dữ liệu và giao tiếp cụ thể. Use case phụ thuộc interface, nhờ đó có thể dùng adapter in-memory để test và bổ sung adapter database sau này. Xem [domain](../apps/order-service/src/domain/order.aggregate.ts), [use case](../apps/order-service/src/application/use-cases/create-order.ts) và [repository](../apps/order-service/src/application/ports/order-repository.ts).

## Web UI

![Sơ đồ 2 — 03-component-design](images/03-component-design-02.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart LR
    User["Người dùng"] -->|"Thao tác"| UI["Trang sản phẩm / đơn hàng"]
    UI -->|"Gọi hàm API"| API["WebApiClient"] -->|"HTTP"| Gateway["API Gateway"]
    Gateway -->|"JSON response"| API -->|"Dữ liệu / lỗi"| UI
```

</details>

UI trình bày dữ liệu và thu nhận thao tác; [WebApiClient](../apps/web/src/services/api-client.ts) gom cách gọi API. Màn hình mẫu: [ProductList](../apps/web/src/features/catalog/ProductList.tsx), [OrderPage](../apps/web/src/features/orders/OrderPage.tsx).

## API Gateway

![Sơ đồ 3 — 03-component-design](images/03-component-design-03.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart LR
    Request["HTTP request"] --> Route{"Route?"}
    Auth["Kiểm tra token / quyền"] --> Route
    Route -->|"Products"| C["Catalog"]
    Route -->|"Orders"| O["Ordering"]
    Route -->|"Inventory"| I["Inventory"]
    Route -->|"Health"| H["Health endpoint"]
    Route --> Response["HTTP response"]
```

</details>

[Gateway mẫu](../apps/api-gateway/src/main.ts) xử lý routing, xác thực và một số logic ghép dữ liệu. Trước production cần đánh giá lại cách cấp token, cấu hình quyền và kết nối service.

## Catalog

![Sơ đồ 4 — 03-component-design](images/03-component-design-04.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart LR
    Request["Yêu cầu sản phẩm"] --> Controller["CatalogController"] --> Repo["CatalogRepository"] --> Store[("In-memory data")]
    Store --> Repo --> Controller
```

</details>

Catalog quản lý ID, SKU, tên và giá. Ordering tra giá từ Catalog thay vì chỉ tin giá do client gửi. [Catalog HTTP server](../apps/catalog-service/src/main.ts) mặc định sử dụng repository in-memory.

## Inventory

![Sơ đồ 5 — 03-component-design](images/03-component-design-05.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart TB
    Request["ReserveStock<br/>orderId + danh sách sản phẩm"] --> Check{"Hợp lệ và đủ hàng?"}
    Check -->|"Có"| Reserve["Giảm available<br/>tăng reserved"] --> Record["Lưu reservation"]
    Check -->|"Không"| Reject["Từ chối / hoàn tác<br/>item đã giữ"]
    Record -->|"Thanh toán lỗi"| Release["ReleaseStock<br/>trả hàng về available"]
```

</details>

Ví dụ: tổng 10, đang giữ 2, có thể bán 8. Giữ thêm 3 thì đang giữ 5 và có thể bán 5. Nếu thanh toán lỗi, release trả 3 về kho khả dụng. [Mã mẫu](../apps/inventory-service/src/application/reserve-stock.ts) dùng in-memory; database thật cần kiểm thử transaction và cạnh tranh đồng thời.

## Ordering

![Sơ đồ 6 — 03-component-design](images/03-component-design-06.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart TB
    Cmd["Create / Place Order command"] --> UC["Order use case"]
    UC --> Aggregate["Order aggregate"]
    UC --> CatalogPort["Catalog port"]
    UC --> InventoryPort["Inventory port"]
    UC --> PaymentPort["Payment port"]
    UC --> RepoPort["Order repository port"]
```

</details>

Ordering điều phối quá trình đặt hàng, yêu cầu các thành phần sở hữu dữ liệu khác cung cấp thông tin hoặc thực hiện hành động.

## Payment

![Sơ đồ 7 — 03-component-design](images/03-component-design-07.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart LR
    Order["Order use case"] -->|"orderId + số tiền"| Port["PaymentPort"] --> Simulator["Payment simulator"]
    Simulator -->|"Thành công / thất bại"| Order
```

</details>

Payment hiện được mô phỏng trong [place-order.ts](../apps/order-service/src/application/place-order.ts). Khi tích hợp nhà cung cấp thật cần xử lý xác thực, timeout, idempotency, đối soát và trạng thái chưa chắc chắn: timeout không chứng minh giao dịch chưa bị trừ tiền.
