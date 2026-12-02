<div align="center">

# Travel Management System (TMS)

**An enterprise-grade, role-based Corporate Travel, Expense Audit & Reimbursement Platform**

[![.NET 10](https://img.shields.io/badge/.NET-10.0-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![ASP.NET Core](https://img.shields.io/badge/ASP.NET%20Core-Web%20API-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)](https://learn.microsoft.com/aspnet/core/)
[![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?style=for-the-badge&logo=angular&logoColor=white)](https://angular.dev/)
[![Angular Material M3](https://img.shields.io/badge/Material%203-Design-005FB8?style=for-the-badge&logo=materialdesign&logoColor=white)](https://material.angular.dev/)
[![TypeScript 6](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![SQL Server](https://img.shields.io/badge/SQL%20Server-EF%20Core%2010-CC2927?style=for-the-badge&logo=microsoftsqlserver&logoColor=white)](https://learn.microsoft.com/ef/core/)


*Built with a **3-Layer Architecture using Dependency Inversion** on **ASP.NET Core 10** and a signal-driven **Angular 22 + Material M3** client, featuring multi-tier approvals, grade-based travel policy checks, in-app receipt auditing, and reimbursement workflows.*

</div>

---

## 📋 Overview

**Travel Management System (TMS)** digitizes the complete lifecycle of corporate business travel — from initial trip planning and automated grade-policy checks to multi-tier approvals, itemized daily expense claims, receipt verification, and finance payout settlement.

It is engineered as a production-style full-stack application with strict separation of concerns, role-based access control across **4 organizational personas**, optimistic concurrency protection on approvals, and a responsive Material 3 interface localized for Indian enterprises.

---

## ✨ Engineering Highlights

- **3-Layer Architecture with Dependency Inversion (`TMS.Api` → `TMS.Business` ← `TMS.Data`):** `TMS.Business` has **zero project or NuGet dependencies** and owns all domain entities, models, business services, and repository/storage interfaces. `TMS.Data` depends inward on `TMS.Business` to implement EF Core 10 repositories, JWT/refresh token services, password hashing, and receipt storage; `TMS.Api` controllers depend only on `TMS.Business`, referencing `TMS.Data` solely inside `Program.cs` as the DI composition root.
- **Enterprise Material M3 Design System & Light/Dark Theme:** Custom Cobalt-Slate Light and Dark themes (`ThemeService` persisted in `localStorage`), self-hosted `Inter` typography and `Material Icons`, collapsible hover-to-expand desktop navigation rail (`72px` → full sidebar), and unified shared UI primitives (`KpiCard`, `PageHeader`, `StatusChip`, `SkeletonLoader`, `ErrorBanner`, `EmptyState`).
- **Stateless Auth + Refresh Token Rotation:** Short-lived JWT Bearer access tokens paired with database-persisted refresh token rotation, `PasswordHasher<User>` credential security, silent refresh handling in Angular's functional `jwtInterceptor`, and role quick-fill buttons on `/login` (`Employee`, `Manager`, `Finance`) for rapid testing.
- **Multi-Tier Approval & Optimistic Concurrency:** Sequential **Manager → Finance** approval pipeline protected by EF Core `RowVersion` concurrency tokens on `TravelApproval` and centralized `ProblemDetails` (`409 Conflict`, `400`, `401`, `404`) exception handling.
- **Policy-Aware Travel Planning & Admin Policy Management:** Evaluates trip requests against employee-grade travel policies (Flight/Train tiers and limits), records `TravelRequestPolicyViolations` for reviewer visibility, and provides full Admin CRUD & activation toggles at `/admin/travel-policies`.
- **Itinerary Management & Activity-Linked Expenses:** Dedicated `/itinerary` workspace featuring a day-by-day visual timeline and list view for trip activities (`TravelActivitiesController`), inline **Include Associated Expense** creation, and categorized expense items (`Food`, `Stay`, `Transport`, `Miscellaneous`).
- **Zero-Friction In-App Receipt Auditing:** Finance reviewers and employees preview uploaded **PDFs (`<iframe>`) and images** directly inside an Angular Material modal backed by `Blob` object URLs with automatic memory cleanup (`URL.revokeObjectURL`) — no forced file downloads.
- **Modern Angular 22 Frontend:** 100% standalone components, Angular Signals, lazy-loaded feature routes, functional `authGuard` / `guestGuard` / `roleGuard`, and Material M3 theming.

---

## 🏛️ System Architecture

```mermaid
flowchart TB

    subgraph CLIENT["CLIENT LAYER"]
        direction TB
        ANGULAR["Angular 22"]
        UI["Pages · Components · Angular Material"]
        ROUTING["Angular Router · Route Guards"]
        HTTP["API Services · HTTP Interceptors"]

        ANGULAR --> UI
        ANGULAR --> ROUTING
        ANGULAR --> HTTP
    end

    subgraph APPLICATION["APPLICATION LAYER — ASP.NET Core 10"]
        direction TB

        subgraph API["TMS.Api — Presentation"]
            PIPELINE["Exception Handling Middleware<br/>JWT Authentication<br/>Role-Based Authorization"]
            CONTROLLERS["Controllers · DTOs · AutoMapper"]
            DI["Program.cs — Dependency Injection"]

            PIPELINE --> CONTROLLERS
        end

        subgraph BUSINESS["TMS.Business — Business Logic"]
            SERVICES["Business Services<br/>Validation · Business Rules"]
            DOMAIN["Entities · Enums"]
            INTERFACES["Repository Interfaces"]

            SERVICES --- DOMAIN
            SERVICES --> INTERFACES
        end

        subgraph DATA["TMS.Data — Infrastructure"]
            REPOSITORIES["Repository Implementations"]
            CONTEXT["EF Core 10<br/>ApplicationDbContext"]
            INFRA["JWT · Password Hashing<br/>Receipt File Handling"]

            REPOSITORIES --> CONTEXT
            CONTEXT --- INFRA
        end
    end

    subgraph PERSISTENCE["PERSISTENCE LAYER"]
        SQL[("SQL Server Express<br/>TMS Database")]
        FILES[("Local File Storage<br/>Expense Receipts")]
    end

    HTTP -->|"HTTPS · JSON · Bearer JWT"| PIPELINE
    CONTROLLERS --> SERVICES
    INTERFACES -.->|"Implemented by"| REPOSITORIES
    DI -.->|"Registers implementations"| SERVICES
    DI -.->|"Registers implementations"| REPOSITORIES
    CONTEXT --> SQL
    INFRA --> FILES
```

### Project Dependency Structure

```mermaid
flowchart TD
    API["TMS.Api"]
    BUSINESS["TMS.Business"]
    DATA["TMS.Data"]

    API -->|"Project Reference"| BUSINESS
    API -->|"Project Reference"| DATA
    DATA -->|"Project Reference"| BUSINESS
```

---

## Business Workflow

### Travel Request Approval Workflow

```mermaid
flowchart TD
    A(["Employee submits travel request"])
    B["System evaluates applicable travel policies"]
    C["System records policy violations, if any"]
    D["Request enters Manager approval queue"]
    E["Manager reviews request and policy violations"]
    F{"Manager decision"}
    G["Request enters Finance approval queue"]
    H["Finance reviews travel request"]
    I{"Finance decision"}
    J(["Travel request rejected"])
    K["Travel request approved"]
    L(["Employee can manage trip activities and expenses"])

    A --> B --> C --> D --> E --> F
    F -->|"Reject"| J
    F -->|"Approve"| G
    G --> H --> I
    I -->|"Reject"| J
    I -->|"Approve"| K --> L
```

### Expense Claim Approval Workflow

```mermaid
flowchart TD
    A(["Employee completes trip"])
    B["Employee records expenses and receipts"]
    C["Employee submits expense claim"]
    D["Finance reviews claim and receipts"]
    E{"Finance decision"}

    F["Request corrections from employee"]
    G["Employee updates expense claim"]
    H["Finance reviews resubmitted claim"]

    I["Reject expense claim"]
    J["Approve expense claim"]
    K["System creates pending reimbursement"]
    L["Finance records payment"]
    M(["Reimbursement completed"])

    A --> B --> C --> D --> E

    E -->|"Request resubmission"| F
    F --> G --> H --> E

    E -->|"Reject"| I
    E -->|"Approve"| J
    J --> K --> L --> M
```

---

## 🗄️ Database Schema & ER Diagram

### Core Entity Relationships

| Relationship | Cardinality | Meaning |
|---|---|---|
| `Role → User` | `1 : Many` | One role can belong to multiple users. |
| `User → Employee` | `1 : 0..1` | A user account can have one employee record. |
| `Employee → TravelRequest` | `1 : Many` | An employee can submit multiple requests. |
| `TravelRequest → TravelApproval` | `1 : Many` | A request can have multiple approval records. |
| `TravelRequest → ExpenseClaim` | `1 : 0..1` | One request can have one expense claim. |
| `ExpenseClaim → ExpenseItem` | `1 : Many` | A claim contains multiple expense items. |
| `ExpenseItem → ExpenseReceipt` | `1 : Many` | An expense can have multiple receipts. |
| `TravelRequest → TravelActivity` | `1 : Many` | A trip can contain multiple activities. |
| `TravelActivity → ExpenseItem` | `0..1 : 0..1` | An activity can optionally have one associated expense. |
| `ExpenseClaim → Reimbursement` | `1 : 0..1` | An approved claim can generate one reimbursement. |

```mermaid
erDiagram

    ROLE {
        int Id PK
        string Name
    }

    USER {
        int Id PK
        int RoleId FK
        string FullName
        string Email
    }

    REFRESH_TOKEN {
        int Id PK
        int UserId FK
        string TokenHash
    }

    DEPARTMENT {
        int Id PK
        string Name
    }

    EMPLOYEE_GRADE {
        int Id PK
        string GradeCode
        string GradeName
    }

    EMPLOYEE {
        int Id PK
        int UserId FK
        int DepartmentId FK
        int GradeId FK
        int ManagerId FK
        string EmployeeCode
        string Designation
    }

    TRAVEL_REQUEST {
        int Id PK
        int EmployeeId FK
    }

    TRAVEL_POLICY {
        int Id PK
        int GradeId FK
        int PolicyType
        decimal NumericValue
        boolean IsActive
    }

    TRAVEL_REQUEST_POLICY_VIOLATION {
        int Id PK
        int TravelRequestId FK
        int TravelPolicyId FK
    }

    TRAVEL_APPROVAL {
        int Id PK
        int TravelRequestId FK
        int ApproverEmployeeId FK
        int ApprovalType
        int ApprovalStatus
    }

    AUDIT_LOG {
        int Id PK
        int UserId FK
        string Action
        string EntityName
        string EntityId
    }

    TRAVEL_ACTIVITY {
        int Id PK
        int TravelRequestId FK
        string Title
        string Location
    }

    EXPENSE_CLAIM {
        int Id PK
        int TravelRequestId FK
        int Status
    }

    EXPENSE_ITEM {
        int Id PK
        int ExpenseClaimId FK
        int TravelActivityId FK
        decimal Amount
        int Category
    }

    EXPENSE_RECEIPT {
        int Id PK
        int ExpenseItemId FK
        string FileName
        string FilePath
    }

    EXPENSE_CLAIM_REVIEW {
        int Id PK
        int ExpenseClaimId FK
        int FinanceEmployeeId FK
        int Decision
    }

    REIMBURSEMENT {
        int Id PK
        int ExpenseClaimId FK
        int PaidByEmployeeId FK
        decimal Amount
        int Status
    }

    ROLE ||--o{ USER : has
    USER ||--o| EMPLOYEE : belongs_to
    USER ||--o{ REFRESH_TOKEN : owns
    USER ||--o{ AUDIT_LOG : generates

    DEPARTMENT ||--o{ EMPLOYEE : contains
    EMPLOYEE_GRADE ||--o{ EMPLOYEE : assigned_to
    EMPLOYEE_GRADE o|--o{ TRAVEL_POLICY : applies_to
    EMPLOYEE o|--o{ EMPLOYEE : manages

    EMPLOYEE ||--o{ TRAVEL_REQUEST : submits
    TRAVEL_REQUEST ||--o{ TRAVEL_APPROVAL : requires
    EMPLOYEE o|--o{ TRAVEL_APPROVAL : approves

    TRAVEL_REQUEST ||--o{ TRAVEL_REQUEST_POLICY_VIOLATION : has
    TRAVEL_POLICY o|--o{ TRAVEL_REQUEST_POLICY_VIOLATION : triggers

    TRAVEL_REQUEST ||--o{ TRAVEL_ACTIVITY : contains
    TRAVEL_REQUEST ||--o| EXPENSE_CLAIM : has

    EXPENSE_CLAIM ||--o{ EXPENSE_ITEM : contains
    TRAVEL_ACTIVITY o|--o| EXPENSE_ITEM : associated_with
    EXPENSE_ITEM ||--o{ EXPENSE_RECEIPT : has

    EXPENSE_CLAIM ||--o{ EXPENSE_CLAIM_REVIEW : reviewed_through
    EMPLOYEE ||--o{ EXPENSE_CLAIM_REVIEW : reviews

    EXPENSE_CLAIM ||--o| REIMBURSEMENT : generates
    EMPLOYEE o|--o{ REIMBURSEMENT : records_payment
```

---

## 👥 Role-Based Capabilities

| Role | Route Scope | Core Capabilities |
|---|---|---|
| **Employee** | `/travel-requests`, `/my-trips`, `/itinerary`, `/expense-claims`, `/reimbursements` | Create, edit, submit, and cancel travel requests; view policy violation flags; track **Active Trips** & **History**; manage day-by-day trip **Itinerary** activities with inline associated expenses; build categorized (`Food`, `Stay`, `Transport`, `Miscellaneous`) itemized expense claims; upload & preview receipts in-app; resubmit claims when requested; track reimbursement payouts. |
| **Manager** | `/manager/approvals` *(+ Employee self-service routes)* | Review department travel requests in an approval queue; approve or reject with review comments; inspect historical approval decisions alongside personal trip & itinerary management. |
| **Finance** | `/finance/approvals`, `/finance/expense-reviews`, `/finance/reimbursements`, `/finance/history` | Perform tier-2 travel request approvals; audit submitted expense claims and inspect receipts in-app; approve, reject, or request claim resubmission; settle approved claims by recording payout transaction references (UTR / NEFT / IMPS); inspect **Finance History Logs** with on-demand ID lookup. |
| **Admin** | `/admin/employees`, `/admin/travel-policies` | Manage employee directory and lifecycle (create, inspect, and edit employee profiles); assign departments, employee grades, and RBAC roles (`Employee`, `Manager`, `Finance`, `Admin`); create, update, and activate/deactivate grade-based travel policies. |

---

## 🛠️ Tech Stack

### Backend
| Technology | Purpose |
|---|---|
| **ASP.NET Core 10 (`net10.0`)** | RESTful Web API, DI container, middleware pipeline |
| **Entity Framework Core 10 + SQL Server** | Code-first ORM, relational modeling, migrations, `RowVersion` concurrency |
| **JWT Bearer + Refresh Tokens** | Role-based authentication & token rotation |
| **ASP.NET Core Identity PasswordHasher** | Salted PBKDF2 password hashing |
| **AutoMapper 17** | Clean DTO ↔ Command/Entity mapping |
| **OpenAPI + Scalar (`Scalar.AspNetCore`)** | Interactive API documentation at `/scalar/v1` with Bearer auth |

### Frontend
| Technology | Purpose |
|---|---|
| **Angular 22** | Standalone components, Signals, `@angular/router` lazy loading |
| **Angular Material M3 + CDK 22** | Enterprise UI components, dialogs, responsive shell, M3 tokens |
| **TypeScript 6** | Strict end-to-end static typing across models, services & guards |
| **Vitest 4 + JSDOM** | Fast unit & component test runner (**61 test files, 245 tests**) |
| **`@angular/common/locales/en-IN`** | Indian Rupee (`₹` / `INR`) & `en-IN` number/date formatting |

---

## 📁 Project Structure

```text
Travel-Management-System/
├── compose.yaml                      # Multi-container production stack (SQL Server + .NET API + Nginx SPA)
├── production-pending.sql            # Incremental SQL migration script for production database updates
├── Backend/
│   └── TMS.Api/
│       ├── Dockerfile                # Multi-stage .NET 10 SDK/ASP.NET runtime image (port 8080)
│       ├── TMS.Api/                  # Controllers, DTOs, AutoMapper Profiles, Exception Middleware, Program.cs
│       ├── TMS.Business/             # Domain Entities, Service Interfaces & Business Logic, Models
│       └── TMS.Data/                 # ApplicationDbContext, EF Core Migrations, Repositories, JWT & Storage Services
└── Frontend/
    └── TMS.Client/
        ├── Dockerfile                # Multi-stage Node 24 + Nginx Alpine image (ports 80/443)
        ├── nginx.conf                # SPA routing, TLS, and /api reverse-proxy configuration
        ├── proxy.conf.json           # Proxies /api/* requests to https://localhost:7068 in development
        └── src/
            ├── styles/               # Cobalt-Slate Material M3 tokens, Light/Dark themes, status tokens
            └── app/
                ├── core/             # AuthService, ThemeService, NotificationService, guards & interceptors
                ├── features/         # Dashboard, Travel Requests, My Trips, Itinerary, Expense Claims,
                │                     # Reimbursements, Manager Approvals, Finance Reviews/Payouts/History,
                │                     # Admin Employees & Travel Policies
                ├── layout/           # Collapsible AppShell, Sidebar, TopToolbar, AuthLayout, role-based nav config
                └── shared/           # KpiCard, PageHeader, StatusChip, SkeletonLoader, ErrorBanner, Dialogs
```

---

## 🔌 API Surface Overview

All endpoints are secured with JWT Bearer authentication (except `/api/auth/*`) and documented interactively via **Scalar** in development at `https://localhost:7068/scalar/v1`.

| Controller | Base Route | Authorized Roles | Responsibility |
|---|---|---|---|
| `AuthController` | `/api/auth` | Anonymous | Login, refresh token rotation, logout |
| `TravelRequestsController` | `/api/travelrequests` | `Employee, Manager` | Create, update, list, submit, cancel travel requests |
| `TravelActivitiesController` | `/api/trips/{travelRequestId}/activities`, `/api/activities` | `Employee, Manager` | Manage trip itinerary activities & linked expense metadata |
| `ManagerApprovalsController` | `/api/manager/approvals` | `Manager` | Pending team queue, approve/reject, decision history |
| `FinanceApprovalsController` | `/api/finance/approvals` | `Finance` | Tier-2 travel approvals queue & decisions |
| `ExpenseClaimsController` | `/api/trips/{travelRequestId}/expense-claim` | `Employee, Manager` | Categorized expense claim items, receipt upload/download, submit |
| `FinanceExpenseClaimsController` | `/api/finance/expense-claims` | `Finance` | Audit claims, preview receipts, approve / reject / request resubmission |
| `EmployeeReimbursementsController` | `/api/reimbursements` | `Employee, Manager` | Track personal reimbursement status & payment references |
| `FinanceReimbursementsController` | `/api/finance/reimbursements` | `Finance` | Pending payout queue, single-ID lookup & record UTR/NEFT payment |
| `EmployeesController` | `/api/employees` | `Admin` | Employee creation, profile updates (`PUT`), listing, role/grade assignment |
| `TravelPoliciesController` | `/api/travel-policies` | `Admin` | Create, update, filter, and activate/deactivate grade travel policies |
| `RolesController` | `/api/roles` | `Admin` | Query available system roles |

---

## 🚀 Getting Started (Local Development)

### Prerequisites
- [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)
- [Node.js 20+](https://nodejs.org/) & npm
- Microsoft SQL Server (LocalDB, Developer, Express, or container instance)

### 1. Clone the Repository
```bash
git clone https://github.com/nixRoodra/Travel-Management-System.git
cd Travel-Management-System
```

### 2. Configure & Run the Backend API
1. Update the database connection string (`ConnectionStrings:DefaultConnection`) and JWT signing key (`Jwt:Key`, minimum 32 bytes) in `Backend/TMS.Api/TMS.Api/appsettings.Development.json` (or via `dotnet user-secrets`).
2. Apply Entity Framework Core migrations to create the schema:
   ```bash
   cd Backend/TMS.Api
   dotnet ef database update --project TMS.Data --startup-project TMS.Api
   ```
3. Launch the API with the HTTPS profile:
   ```bash
   cd TMS.Api
   dotnet run --launch-profile https
   ```
   - **API Base URL:** `https://localhost:7068` (HTTP fallback: `http://localhost:5110`)
   - **Interactive API Docs (Scalar):** `https://localhost:7068/scalar/v1`

### 3. Run the Angular Frontend
In a separate terminal:
```bash
cd Frontend/TMS.Client
npm install
npm start
```
- **Web App:** `http://localhost:4200`
- Development API calls to `/api/*` are automatically forwarded to `https://localhost:7068` via `proxy.conf.json`.

---

## 🐳 Docker Compose Deployment (`compose.yaml`)

The repository ships with a production-ready multi-container setup in [`compose.yaml`](compose.yaml) orchestrating SQL Server, the .NET 10 Web API, and the Nginx-served Angular SPA.

### Services & Architecture

| Service | Container | Image / Build | Ports & Volumes | Network(s) |
|---|---|---|---|---|
| `database` | `tms-sql` | `mcr.microsoft.com/mssql/server:2025-latest` (`Express`) | Named volume `tms_sqlserver_data:/var/opt/mssql` · `sqlcmd` healthcheck | `tms-internal` (internal only) |
| `api` | `tms-api` | `Backend/TMS.Api/Dockerfile` (`dotnet/sdk:10.0` → `aspnet:10.0`, port `8080`, non-root `app` user) | `/var/tms/receipts:/var/tms/receipts` | `tms-internal`, `tms-web` |
| `web` | `tms-web` | `Frontend/TMS.Client/Dockerfile` (`node:24-alpine` → `nginx:stable-alpine`) | Host ports `80:80`, `443:443` · `/var/www/certbot:ro`, `/etc/letsencrypt:ro` | `tms-web` |

### Environment & Secrets Setup

`compose.yaml` loads secrets from host env files (adjust the `env_file` paths in `compose.yaml` if deploying to a different host directory):
- **`/home/azureuser/tms-secrets/sql.env`** — SQL Server SA password (`MSSQL_SA_PASSWORD`)
- **`/home/azureuser/tms-secrets/api.env`** — `ConnectionStrings__DefaultConnection`, `Jwt__Key`, and receipt storage configuration

### Common Commands

```bash
# Build images and start all services in detached mode
docker compose up -d --build

# Check container health & running status
docker compose ps

# Tail logs across services (or target a single service: api, web, database)
docker compose logs -f

# Stop and remove containers (preserves tms_sqlserver_data volume)
docker compose down
```

### Applying Production Database Updates

When deploying V2 schema changes (such as `ExpenseCategory` and `TravelActivities`) to an existing production SQL Server instance, run [`production-pending.sql`](production-pending.sql) against the target database or execute it inside the running `tms-sql` container.

---

## 🧪 Verification & Testing

```bash
# Run Frontend unit & component tests (Vitest — 61 test files, 245 tests)
cd Frontend/TMS.Client
npm test -- --watch=false

# Type-check Frontend TypeScript
npx tsc -p tsconfig.app.json --noEmit
npx tsc -p tsconfig.spec.json --noEmit

# Build Frontend production bundle
npm run build

# Build & verify Backend solution (.NET 10)
cd Backend/TMS.Api
dotnet build
```

---

## 📬 Contact

Built by **[@nixRoodra](https://github.com/nixRoodra)** — feel free to connect or explore the codebase!
