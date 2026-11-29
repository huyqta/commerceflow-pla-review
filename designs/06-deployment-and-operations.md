# 6. Triển khai và vận hành

[Mục lục](README.md) · Trước: [Tích hợp](05-integration-and-resilience.md) · Tiếp: [Pattern và lộ trình học](07-patterns-and-learning.md)

## Local — cấu hình mẫu

![Sơ đồ 1 — 06-deployment-and-operations](images/06-deployment-and-operations-01.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart TB
    Dev["Máy developer"]
    subgraph Compose["Docker Compose"]
        Gateway["API Gateway container"] -->|"DATABASE_URL"| DB[("PostgreSQL container")]
    end
    Dev -->|"HTTP :3000"| Gateway
    Dev -->|"PostgreSQL :5432"| DB
```

</details>

[Compose](../infra/docker/docker-compose.yml) khai báo gateway và PostgreSQL; không dựng đầy đủ toàn bộ microservices. Cấu hình là một artifact, không phải bằng chứng đã chạy thành công end-to-end.

## Google Cloud — thiết kế đích

![Sơ đồ 2 — 06-deployment-and-operations](images/06-deployment-and-operations-02.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart TB
    User["Người dùng"] --> Web["Web hosting phù hợp"] --> Gateway["Cloud Run<br/>API Gateway"]
    Gateway --> Services["Backend services<br/>dự kiến trên Cloud Run"]
    Services --> SQL[("Cloud SQL<br/>PostgreSQL")]
    Services --> PubSub["Pub/Sub"]
    Services --> Secret["Secret Manager"]
    CI["GitHub Actions"] -. "Build / triển khai theo kế hoạch" .-> Gateway
    Observe["Logging / Monitoring / tracing"] -. "Quan sát" .-> Services
```

</details>

[Terraform lab](../infra/terraform/environments/lab/main.tf) khai báo Cloud Run gateway, một Cloud SQL instance và `order_db`, Pub/Sub topic/subscription và Secret Manager secrets. Các phần khác trên sơ đồ là dự kiến; tài nguyên chưa được provision. Cloud Run gateway được cấu hình min instances 0 và max instances 3. GKE dành cho lab riêng có kế hoạch teardown; ngân sách dự kiến không phải hard spending cap.

## Kubernetes lab — manifest mẫu

![Sơ đồ 3 — 06-deployment-and-operations](images/06-deployment-and-operations-03.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart LR
    Traffic["Traffic nội bộ"] --> Service["Kubernetes Service"]
    Service --> Pod1["Gateway Pod 1"]
    Service --> Pod2["Gateway Pod 2"]
    HPA["HPA: theo dõi CPU"] -. "Điều chỉnh số Pod" .-> Pod1
    HPA -. "Điều chỉnh số Pod" .-> Pod2
    Probes["Readiness / liveness probes"] -. "Kiểm tra" .-> Pod1
    Probes -. "Kiểm tra" .-> Pod2
```

</details>

Service cung cấp địa chỉ ổn định; readiness xác định khả năng nhận traffic; liveness giúp phát hiện tiến trình cần khởi động lại; HPA điều chỉnh số Pod theo tải. Xem [manifest](../infra/kubernetes/base/deployment.yaml). Chưa có bằng chứng cluster GKE thật chạy manifest.

## Quan sát một request

![Sơ đồ 4 — 06-deployment-and-operations](images/06-deployment-and-operations-04.svg)

<details>
<summary>Mã Mermaid để chỉnh sửa</summary>

```mermaid
flowchart LR
    Request["Request<br/>correlationId: trace-123"] --> GW["Gateway log<br/>trace-123"] --> Order["Order log<br/>trace-123"]
    Order --> Inv["Inventory log<br/>trace-123"]
    Order --> Pay["Payment log<br/>trace-123"]
```

</details>

Correlation ID giúp liên kết các sự kiện của cùng một yêu cầu để điều tra lỗi. Mã có metadata và [runbook](../docs/runbook.md) mô tả cách dùng; Cloud Logging, Monitoring và tracing thật vẫn là kế hoạch.
