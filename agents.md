# Frontend Agents Documentation

## Project Overview

Frontend application for **Exit to Qatar** - A bus travel/umrah pilgrimage management system built with React + TypeScript + Vite.

## Tech Stack

- **Framework**: React 18 + TypeScript
- **Routing**: React Router DOM v6
- **State Management**: Zustand
- **HTTP Client**: Axios
- **UI Components**: Custom components (src/components/ui)
- **Build Tool**: Vite
- **Styling**: CSS with CSS Variables

---

## Route Structure

### Public Routes (Guest)

| Route | Component | Description |
|-------|-----------|-------------|
| `/` | HomePage | Landing page |
| `/jadwal-bus` | JadwalBusPage | Bus schedule listing |
| `/destinasi` | DestinasiPage | Destination listing |
| `/kontak` | KontakPage | Contact information |
| `/register` | RegisterPage | Jamaah registration |
| `/invoice-detail` | InvoiceDetailPage | Invoice detail view |
| `/payment-status` | PaymentStatusPage | Payment status check |
| `/check-in` | CheckInPage | Check-in page |
| `/testc` | MyPage | Test component |

### Admin Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/admin/login` | AdminLoginPage | Admin authentication |
| `/admin/dashboard` | AdminDashboard | Dashboard overview |
| `/admin/staffs` | AdminStaff | Staff list |
| `/admin/staffs/form` | AdminStaffForm | Staff create/edit |
| `/admin/staffs/:id` | AdminStaffDetail | Staff detail view |
| `/admin/services` | AdminService | Service list |
| `/admin/services/form` | AdminServiceForm | Service create/edit |
| `/admin/services/:id` | AdminServiceDetail | Service detail view |
| `/admin/invoices` | AdminInvoice | Invoice list |
| `/admin/invoices/form` | AdminInvoiceForm | Invoice create/edit |
| `/admin/invoices/:id` | AdminInvoiceDetail | Invoice detail view |
| `/admin/customers` | AdminCustomer | Customer/Jamaah list |
| `/admin/customers/form` | AdminCustomerForm | Customer create/edit |
| `/admin/customers/:id` | AdminCustomerDetail | Customer detail view |
| `/admin/payments` | AdminPayment | Payment management |
| `/admin/departures` | AdminDeparture | Departure management |
| `/admin/refunds` | AdminRefund | Refund management |
| `/admin/reports` | AdminReports | Reports generation |
| `/admin/buses` | AdminBus | Bus fleet management |
| `/admin/buses/form` | AdminBusForm | Bus create/edit |
| `/admin/buses/:id` | AdminBusDetail | Bus detail view |

---

## Features

### 1. Guest Features

#### 1.1 Home Page
- Hero section with call-to-action
- Featured destinations
- Bus schedule highlights

#### 1.2 Bus Schedule (JadwalBus)
- Browse available bus schedules
- Filter by date/route
- View bus details and pricing

#### 1.3 Destination (Destinasi)
- View available destinations
- Destination details with images
- Related packages

#### 1.4 Contact (Kontak)
- Contact information display
- Contact form submission

#### 1.5 Registration (RegisterPage)
- Jamaah registration form
- Personal data collection
- Package selection
- Document upload support

#### 1.6 Invoice Detail
- View invoice details
- Payment breakdown
- Download invoice

#### 1.7 Payment Status
- Check payment status
- Payment confirmation
- Payment history

#### 1.8 Check-in
- Online check-in for travelers
- QR code generation

---

### 2. Admin Features

#### 2.1 Dashboard
- Overview statistics
- Recent activities
- Quick actions
- Charts and visualizations

#### 2.2 Staff Management
- CRUD operations for staff
- Role assignment
- Staff profile management

#### 2.3 Service Management
- Package/service CRUD
- Pricing management
- Service availability

#### 2.4 Invoice Management
- Invoice generation
- Invoice tracking
- Status updates
- Payment linking

#### 2.5 Customer/Jamaah Management
- Jamaah registration list
- Customer details with history
- Group management
- Bulk actions
- Search and filter

#### 2.6 Payment Management
- Payment recording
- Payment verification
- Payment history
- Status tracking

#### 2.7 Departure Management
- Departure scheduling
- Bus assignment
- Passenger list
- Departure status

#### 2.8 Refund Management
- Refund request processing
- Refund status tracking
- Approval workflow

#### 2.9 Reports
- Sales reports
- Departure reports
- Refund reports
- Export functionality (PDF/Excel)

#### 2.10 Bus Management
- Bus fleet inventory
- Bus details (capacity, amenities)
- Maintenance tracking

---

## State Management (Zustand Stores)

| Store | Purpose |
|-------|---------|
| `authStore` | Authentication state, user session |
| `bookingStore` | Booking transaction state |
| `busStore` | Bus fleet data |
| `customerStore` | Customer/Jamaah data |
| `invoiceStore` | Invoice data |
| `loadingStore` | Global loading state |
| `paymentStore` | Payment data |
| `serviceStore` | Services/Packages data |
| `staffStore` | Staff data |
| `useJamaahStore` | Jamaah management state |

---

## Services (API Layer)

| Service | Description |
|---------|-------------|
| `api` | Base API configuration |
| `axios` | Axios instance with interceptors |
| `jamaah.service` | Jamaah/Customer API calls |
| `paket.service` | Package/Service API calls |
| `payment.service` | Payment API calls |

---

## Custom Hooks

| Hook | Purpose |
|------|---------|
| `useMobile` | Mobile device detection |
| `useJamaah` | Jamaah data fetching/management |
| `useBulkJamaah` | Bulk Jamaah operations |
| `usePaket` | Package data management |
| `usePayment` | Payment operations |
| `useRegisterJamaah` | Registration flow |

---

## Reusable Components

### UI Components (`src/components/ui`)
- Button, Input, Select, Modal, Card, Badge, etc.

### Core Components
| Component | Description |
|-----------|-------------|
| `MyTable` | Data table with sorting/pagination |
| `MyForm` | Dynamic form generator |
| `MyPagination` | Pagination control |
| `Multiaction` | Bulk action toolbar |
| `DetailPage` | Detail view layout |
| `RichText` | Rich text editor |
| `LoadingPage` | Full page loading spinner |
| `LoadingOverlay` | Loading overlay for sections |

---

## Data Types

| Type | Description |
|------|-------------|
| `auth` | Authentication types |
| `bus` | Bus entity types |
| `customer` | Customer entity types |
| `invoice` | Invoice entity types |
| `jamaah` | Jamaah entity types |
| `nav` | Navigation types |
| `paket` | Package/Service types |
| `payment` | Payment entity types |
| `service` | Service entity types |
| `staff` | Staff entity types |
| `table` | Table configuration types |

---

## API Endpoints Integration

See `API_Endpoints_Frontend.md` for complete API endpoint documentation.

---

## Development Commands

```bash
# Install dependencies
pnpm install

# Development server
pnpm dev

# Build for production
pnpm build

# Preview production build
pnpm preview

# Lint
pnpm lint

# Type check
pnpm typecheck
```

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend API URL |
| `VITE_APP_TITLE` | Application title |

Environment files: `.env`, `.env.production`

---

## Key Conventions

1. **Routing**: All routes defined in `src/app/router.tsx`
2. **State**: Zustand stores in `src/stores/`
3. **API**: Service files in `src/services/`
4. **Types**: TypeScript interfaces in `src/types/`
5. **Hooks**: Custom hooks in `src/hooks/`
6. **Components**: Reusable components in `src/components/`
7. **Pages**: 
   - Guest pages: `src/pages/guest/`
   - Admin pages: `src/pages/admin/`
   - Admin sections: `src/pages/admin/sections/`
