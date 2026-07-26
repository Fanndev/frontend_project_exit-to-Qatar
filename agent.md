# Frontend Documentation: Exit To Qatar

This document serves as a technical overview of the `frontend_project_exit-to-Qatar` repository. It provides information regarding the technology stack, project structure, state management, routing, and key components.

## 🛠 Technology Stack

The frontend application is built using a modern React ecosystem:

- **Core Framework:** React 19 + TypeScript
- **Build Tool:** Vite
- **Styling:** TailwindCSS v4
- **State Management:** Zustand
- **Routing:** React Router DOM
- **HTTP Client:** Axios (configured in `src/services/axios.ts`)
- **UI Components:** Shadcn UI (Radix UI) + Lucide React (Icons)
- **Notifications:** React Toastify & SweetAlert2
- **Data Visualization:** Recharts
- **Maps:** Leaflet & React-Leaflet
- **QR Code:** html5-qrcode & qrcode.react

## 📁 Project Structure

The source code (`src/`) is organized into the following key directories:

- **`assets/`**: Static assets like images and global styles.
- **`components/`**: Reusable UI components. Often split into contextual subdirectories (e.g., `guest`, `admin`, `ui`).
- **`hooks/`**: Custom React hooks for encapsulating reusable logic.
- **`layouts/`**: Layout wrapper components (e.g., `AdminLayout`, `GuestLayout`) that provide common navigation and structure across different pages.
- **`lib/`**: Integration libraries and utility wrappers (e.g., Shadcn UI `utils.ts`).
- **`pages/`**: Main page components mapped to specific routes. Typically categorized by user roles (e.g., `admin`, `guest`).
- **`services/`**: API integration layer. Contains the `axios.ts` instance configured with base URLs and interceptors (handling authentication tokens and Content-Type).
- **`stores/`**: Zustand state management stores (e.g., `authStore.ts`, `jamaahStore.ts`, `waveStore.ts`) to manage global application state.
- **`types/`**: TypeScript interfaces and type definitions (e.g., `jamaah.ts`) for strict typing across the app.
- **`utils/`**: Helper functions (e.g., date formatting, `decodeToken.ts` for JWT decoding).

## 🚀 Key Architectural Concepts

### 1. State Management (Zustand)
Global state is managed using **Zustand**. Each domain typically has its own store in the `src/stores/` directory.
- Example: `useAuthStore` handles user authentication, token storage, and user role verification.
- Example: `useJamaahStore` handles fetching, paginating, and caching Jamaah data.

### 2. API Integration (Axios)
API calls are routed through a customized Axios instance located at `src/services/axios.ts`.
- The `baseURL` is set to point to the backend API (`/api`).
- **Interceptors** are used to automatically attach JWT authorization headers and handle response errors globally (e.g., redirecting to login on a `401 Unauthorized` response).

### 3. Routing (React Router)
Routing is managed by `react-router-dom`. Routes are typically wrapped in specific Layouts based on the user's role.
- **Guest Routes**: Public-facing forms and pages (e.g., Visa Registration, Landing Page) wrapped in `GuestLayout`.
- **Admin/Internal Routes**: Protected routes requiring authentication, wrapped in `AdminLayout` with a sidebar and header.

### 4. File Uploads
File uploads (such as photos or transfer proofs) are handled via standard `<input type="file" />`.
- Validation is performed on the client-side to enforce file type and size limits (e.g., maximum 2MB per file) before hitting the backend, preventing `HTTP 413 Payload Too Large` errors.

### 5. Styling
- **TailwindCSS** is the primary styling engine.
- Complex and reusable components (like buttons, dialogs, inputs) are often generated using **Shadcn UI** and placed in `src/components/ui/`.
- Dynamic classes are safely merged using `clsx` and `tailwind-merge`.
