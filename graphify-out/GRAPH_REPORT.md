# Graph Report - frontend_project_exit-to-Qatar  (2026-10-04)

## Corpus Check
- 186 files · ~800,748 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 4, .css 2, .conf 1)

## Summary
- 1131 nodes · 3638 edges · 76 communities (61 shown, 15 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 9 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3ae89fb1`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Admin Actions and Dialogs
- Page Routing and Navigation
- Travel Business Documentation
- Customer Filters and Search
- Refund Lists and Pagination
- Graphify Extraction Workflows
- Guest Registration and Check-in
- Authenticated API and Stores
- Radix Controls and Primitives
- Jamaah Hooks and Types
- Departure Payments and Currency
- Admin Sidebar and Tooltips
- Package Metadata and Linting
- Application Runtime Dependencies
- Shadcn Component Configuration
- Application TypeScript Configuration
- App Providers and Maps
- Admin Authentication and Navigation
- Admin Forms and Details
- Node TypeScript Configuration
- Guest Tracking and Tickets
- Service and Invoice Forms
- Departure Scheduling and Activity
- Latest Information Management
- Development Tool Dependencies
- Settings and Address Search
- Dynamic Form Input Controls
- Visa Administration and Types
- Payment Review and Filters
- Tables and Row Selection
- Dropdown Menu Primitives
- Sheet and Sidebar Panels
- Bus Management and Capacity
- Dynamic Payment Detail Display
- Dashboard Reports and Revenue
- Departure Waves and Tables
- Manual Jamaah Registration
- Grouped Action Menus
- Bus Seat Maps
- Staff Forms and Details
- Payment Store and Types
- Customer and Visa Statuses
- Development and Build Scripts
- Vite and Tailwind Build
- Guest Visa Payment
- Daytime Doha Waterfront
- Sunset Skyline Branding
- Check-in Ticket Artwork
- Departure Wave State
- Alya Branded Portrait
- Desi Branded Portrait
- Indoor Portrait Asset
- Masyithah Branded Portrait
- Outdoor Seated Portrait
- About Page Waterfront
- Passenger Bus Artwork
- Misykat Brand Logo
- Nighttime Qatar Waterfront
- Qatar Architecture Collage
- Static About Waterfront
- Vite Logo Artwork
- Frontend Project Overview
- TypeScript Project References
- HTML Entry and SEO
- Dependency Build Allowlist
- Snow Landscape Portrait
- Qatar Flag Artwork
- React Logo Artwork
- Customer Badge Reference

## God Nodes (most connected - your core abstractions)
1. `Button()` - 111 edges
2. `react` - 105 edges
3. `cn()` - 99 edges
4. `DialogContent()` - 79 edges
5. `lucide-react` - 78 edges
6. `Dialog()` - 76 edges
7. `DialogTitle()` - 75 edges
8. `DialogHeader()` - 73 edges
9. `DialogDescription()` - 67 edges
10. `AdminLayout()` - 61 edges

## Surprising Connections (you probably didn't know these)
- `Query feedback and work memory` --semantically_similar_to--> `ActivityLog`  [INFERRED] [semantically similar]
  .codex/skills/graphify/references/query.md → agents.md
- `DropdownMenuCheckboxItem()` --calls--> `cn()`  [EXTRACTED]
  src/components/ui/dropdown-menu.tsx → src/lib/utils.ts
- `DropdownMenuRadioItem()` --calls--> `cn()`  [EXTRACTED]
  src/components/ui/dropdown-menu.tsx → src/lib/utils.ts
- `DropdownMenuLabel()` --calls--> `cn()`  [EXTRACTED]
  src/components/ui/dropdown-menu.tsx → src/lib/utils.ts
- `DropdownMenuShortcut()` --calls--> `cn()`  [EXTRACTED]
  src/components/ui/dropdown-menu.tsx → src/lib/utils.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Structural and semantic graph pipeline** — _codex_skills_graphify_skill_ast_extraction, _codex_skills_graphify_skill_semantic_extraction, _codex_skills_graphify_skill_graph_json, _codex_skills_graphify_skill_community_detection [EXTRACTED 1.00]
- **Full Package registration and automatic allocation** — agents_full_package, agents_jamaah, agents_bus, agents_invoice [EXTRACTED 1.00]
- **Payment settlement and attendance eligibility** — agents_paymenthistory, agents_invoice, agents_jamaah, agents_qr_eligibility [EXTRACTED 1.00]

## Communities (76 total, 15 thin omitted)

### Community 0 - "Admin Actions and Dialogs"
Cohesion: 0.06
Nodes (121): recharts, sweetalert2, SendPreparationBroadcastModal(), SendPreparationBroadcastModalProps, GregorianDatePicker(), GregorianDatePickerProps, RefundCreateDialog(), Button() (+113 more)

### Community 1 - "Page Routing and Navigation"
Cohesion: 0.05
Nodes (84): AdminAddJamaah, AdminBankAccount, AdminBankAccountForm, AdminBlacklist, AdminBus, AdminBusDetail, AdminBusForm, AdminCustomer (+76 more)

### Community 2 - "Travel Business Documentation"
Cohesion: 0.06
Nodes (38): Axios API integration, React 19 and TypeScript, Shadcn Radix UI and TailwindCSS v4, Zustand global state, BalesOtomatis WhatsApp notifications, Bank transfer verification, BlacklistedIdentity, Bus (+30 more)

### Community 3 - "Customer Filters and Search"
Cohesion: 0.09
Nodes (33): axios, Package, PackageSearchCombobox(), PackageSearchComboboxProps, AdminCustomerPage(), BACKEND_BASE, CAN_EDIT_OPTIONS, CHECKIN_OPTIONS (+25 more)

### Community 4 - "Refund Lists and Pagination"
Cohesion: 0.10
Nodes (30): MyPagination(), MyPaginationProps, Pagination(), PaginationContent(), PaginationEllipsis(), PaginationItem(), PaginationLink(), PaginationLinkProps (+22 more)

### Community 5 - "Graphify Extraction Workflows"
Cohesion: 0.11
Nodes (13): Neo4j and FalkorDB Cypher exports, Graphify MCP stdio server, Community wiki export, Cross-repository graph merge, CLAUDE.md graph integration, Post-commit graph rebuild hook, BFS and DFS graph traversal, Whisper video and audio transcription (+5 more)

### Community 6 - "Guest Registration and Check-in"
Cohesion: 0.13
Nodes (25): DuplicateDataModal(), DuplicateDataModalProps, CountryCode, countryCodes, InternationalPhoneInput(), InternationalPhoneInputProps, CheckInPage(), formatDate() (+17 more)

### Community 7 - "Authenticated API and Stores"
Cohesion: 0.17
Nodes (13): react-toastify, zustand, usePaket(), BulkPindahKursiModalProps, api, usePaketStore, BankAccount, BankAccountStore (+5 more)

### Community 8 - "Radix Controls and Primitives"
Cohesion: 0.14
Nodes (21): radix-ui, Avatar(), AvatarBadge(), AvatarFallback(), AvatarGroup(), AvatarGroupCount(), AvatarImage(), SelectContent() (+13 more)

### Community 9 - "Jamaah Hooks and Types"
Cohesion: 0.14
Nodes (22): useBulkJamaah(), useJamaah(), useRegisterJamaah(), BookingState, InvoiceStore, defaultFilters, JamaahState, useJamaahStore (+14 more)

### Community 10 - "Departure Payments and Currency"
Cohesion: 0.20
Nodes (23): EditDpModal(), EditDpModalProps, CustomSelect(), CHECKIN_STATUS_OPTIONS, DepartureDetail(), PAYMENT_STATUS_OPTIONS, READINESS_STATUS_OPTIONS, resolveUrl() (+15 more)

### Community 11 - "Admin Sidebar and Tooltips"
Cohesion: 0.11
Nodes (24): SidebarContext, SidebarContextProps, SidebarGroup(), SidebarGroupAction(), SidebarGroupContent(), SidebarGroupLabel(), SidebarInset(), SidebarMenu() (+16 more)

### Community 12 - "Package Metadata and Linting"
Cohesion: 0.09
Nodes (25): name, private, type, version, class-variance-authority, clsx, eslint, @eslint/js (+17 more)

### Community 13 - "Application Runtime Dependencies"
Cohesion: 0.09
Nodes (23): dependencies, axios, class-variance-authority, clsx, @fontsource-variable/geist, html5-qrcode, lucide-react, qrcode.react (+15 more)

### Community 14 - "Shadcn Component Configuration"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 15 - "Application TypeScript Configuration"
Cohesion: 0.09
Nodes (21): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection, moduleResolution (+13 more)

### Community 16 - "App Providers and Maps"
Cohesion: 0.12
Nodes (12): react, react-quill-new, AppProvider(), GooglePlacesAutocompleteProps, Window, LeafletMapProps, Window, RichTextEditor() (+4 more)

### Community 17 - "Admin Authentication and Navigation"
Cohesion: 0.16
Nodes (15): SidebarContent(), SidebarFooter(), SidebarHeader(), AdminSidebar(), CollapsibleGroup(), NavGroup, navGroups, NavItem (+7 more)

### Community 18 - "Admin Forms and Details"
Cohesion: 0.17
Nodes (15): AdminLayout(), BANK_OPTIONS, BankAccountForm(), ToggleSwitch(), BusDetail(), CapacityRing(), InfoRow(), SectionTitle() (+7 more)

### Community 19 - "Node TypeScript Configuration"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, moduleResolution, noEmit (+11 more)

### Community 20 - "Guest Tracking and Tickets"
Cohesion: 0.18
Nodes (14): ChecklistData, ChecklistItem(), DepartureChecklistPanel(), DepartureChecklistPanelProps, formatDate(), usePayment(), CalculatorPage(), GuestJamaahDetail (+6 more)

### Community 21 - "Service and Invoice Forms"
Cohesion: 0.22
Nodes (12): FormFieldConfig, MyForm(), ServiceForm(), ServiceFormField, ServiceForm(), ServiceFormField, FullPackageFields, ServiceForm() (+4 more)

### Community 22 - "Departure Scheduling and Activity"
Cohesion: 0.15
Nodes (15): ACTIVITY_TYPE_ICON, ActivityItem, AdminDeparturePage(), BusInfo, DEPARTURE_STATUS, DepartureSchedule, FilterDropdown(), FilterOption (+7 more)

### Community 23 - "Latest Information Management"
Cohesion: 0.22
Nodes (11): react-router-dom, DestinasiForm(), DestinasiFormField, ActiveBadge(), FilterDropdown(), STATUS_OPTIONS, InfoTerkiniDetail(), useDestinationStore (+3 more)

### Community 24 - "Development Tool Dependencies"
Cohesion: 0.13
Nodes (15): devDependencies, eslint, @eslint/js, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals, leaflet, @types/leaflet (+7 more)

### Community 25 - "Settings and Address Search"
Cohesion: 0.16
Nodes (11): leaflet, lucide-react, react-dom, TemplateSection(), TemplateSectionProps, OsmAddressAutocomplete(), OsmAddressAutocompleteProps, Suggestion (+3 more)

### Community 26 - "Dynamic Form Input Controls"
Cohesion: 0.17
Nodes (11): DynamicFormProps, FieldValue, FieldWrapper(), FileField(), FormValues, SearchableSelect(), SearchableSelectProps, Input() (+3 more)

### Community 27 - "Visa Administration and Types"
Cohesion: 0.21
Nodes (13): DropdownMenu(), DropdownMenuContent(), DropdownMenuItem(), DropdownMenuTrigger(), ActionCell(), AdminVisaPage(), PaymentBadge(), StatusBadge() (+5 more)

### Community 28 - "Payment Review and Filters"
Cohesion: 0.19
Nodes (14): AdminPaymentPage(), FILTER_OPTIONS, METHOD_CONFIG, METHOD_FILTER_OPTIONS, MethodBadge(), MethodFilter(), MethodKey, PendingJamaahPanel() (+6 more)

### Community 29 - "Tables and Row Selection"
Cohesion: 0.33
Nodes (11): MobileEmpty(), MyTable(), Checkbox(), Table(), TableBody(), TableCaption(), TableCell(), TableFooter() (+3 more)

### Community 30 - "Dropdown Menu Primitives"
Cohesion: 0.17
Nodes (7): DropdownMenuCheckboxItem(), DropdownMenuLabel(), DropdownMenuRadioItem(), DropdownMenuSeparator(), DropdownMenuShortcut(), DropdownMenuSubContent(), DropdownMenuSubTrigger()

### Community 31 - "Sheet and Sidebar Panels"
Cohesion: 0.26
Nodes (9): Sheet(), SheetContent(), SheetDescription(), SheetFooter(), SheetHeader(), SheetOverlay(), SheetPortal(), SheetTitle() (+1 more)

### Community 32 - "Bus Management and Capacity"
Cohesion: 0.27
Nodes (10): BusForm(), AdminBusPage(), BusStatusBadge(), CapacityBar(), PackageFilterDropdown(), STATUS_OPTIONS, StatusFilterDropdown(), useBusStore (+2 more)

### Community 33 - "Dynamic Payment Detail Display"
Cohesion: 0.25
Nodes (9): DEFAULT_ICON, DetailConfig, DetailFieldType, DynamicDetailPage(), DynamicDetailProps, FieldValue(), STATUS_STYLES, StatusVariant (+1 more)

### Community 34 - "Dashboard Reports and Revenue"
Cohesion: 0.25
Nodes (10): DashboardAdminPage(), DashboardData, LOG_ICONS, METHOD_COLORS, PackagePerformance, RevenueData, SectionLabel(), StatCard() (+2 more)

### Community 35 - "Departure Waves and Tables"
Cohesion: 0.35
Nodes (7): useWaveStore, WaveState, BulkAction, ColumnConfig, DynamicTableProps, Wave, WaveRequest

### Community 36 - "Manual Jamaah Registration"
Cohesion: 0.38
Nodes (7): AddJamaahPage(), FormField(), FormSection(), HistoricalJamaahForm(), FormField(), FormSection(), NewJamaahForm()

### Community 37 - "Grouped Action Menus"
Cohesion: 0.28
Nodes (8): ActionGroup, ActionItem, BADGE_CLASSES, ChevronIcon(), groupActions(), MENU_POSITION, MultiActionButton(), MultiActionButtonProps

### Community 38 - "Bus Seat Maps"
Cohesion: 0.32
Nodes (6): BusSeatsData, OccupiedSeat, SeatMap(), SeatMapProps, SeatMapModal(), SeatMapModalProps

### Community 39 - "Staff Forms and Details"
Cohesion: 0.39
Nodes (6): InfoRow(), SectionTitle(), StaffDetail(), StaffForm(), StaffFormField, useStaffStore

### Community 40 - "Payment Store and Types"
Cohesion: 0.61
Nodes (6): PaymentStore, BankTransferUploadPayload, GenericPaymentProofPayload, PaymentHistory, QRISCreateResponse, QRISStatusResponse

### Community 41 - "Customer and Visa Statuses"
Cohesion: 0.29
Nodes (6): BulkVisaUpdateModalProps, PerbaruiDataVisaModalProps, Customer, CustomerStore, JamaahStatus, VisaProgressStatus

### Community 42 - "Development and Build Scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, lint, preview

### Community 43 - "Vite and Tailwind Build"
Cohesion: 0.40
Nodes (3): @tailwindcss/vite, vite, @vitejs/plugin-react-swc

### Community 44 - "Guest Visa Payment"
Cohesion: 0.50
Nodes (4): PaymentMethodType, PaymentType, VisaPaymentPage(), useVisaStore

### Community 46 - "Daytime Doha Waterfront"
Cohesion: 0.50
Nodes (4): Modern high-rise skyline, Palm-lined waterfront promenade, Waterfront skyline image, Wooden boats on blue water

### Community 47 - "Sunset Skyline Branding"
Cohesion: 0.50
Nodes (4): Waterfront skyline at sunset, Flag bearing Misykat lettering, Illuminated waterfront skyscrapers, Wooden passenger boat

### Community 48 - "Check-in Ticket Artwork"
Cohesion: 0.50
Nodes (4): Misykat Group branding, Show QR code to staff at check-in, Package, passport number, bus and seat fields, Exit to Qatar ticket template

### Community 49 - "Departure Wave State"
Cohesion: 0.50
Nodes (3): DepartureWaveSimple, DepartureWaveState, useDepartureWaveStore

### Community 50 - "Alya Branded Portrait"
Cohesion: 0.67
Nodes (3): Alya Fathiah — Admin (printed caption), Misykat Group branding, Branded monochrome staff portrait with gold typography

### Community 51 - "Desi Branded Portrait"
Cohesion: 0.67
Nodes (3): Desi Nurbaeni — Admin (printed caption), Misykat Group logo, Monochrome portrait with gold brand and role lettering

### Community 52 - "Indoor Portrait Asset"
Cohesion: 0.67
Nodes (3): Decorative flower arrangement, Beige headscarf, Indoor portrait photograph

### Community 53 - "Masyithah Branded Portrait"
Cohesion: 0.67
Nodes (3): Misykat Group logo, Masyithah name caption, Monochrome portrait with gold branding

### Community 54 - "Outdoor Seated Portrait"
Cohesion: 0.67
Nodes (3): Outdoor seated portrait photograph, Outdoor tables, drink cups, plants and masonry wall, Smiling seated person wearing a white graphic shirt

### Community 55 - "About Page Waterfront"
Cohesion: 0.67
Nodes (3): Doha waterfront skyline, Sunset waterfront skyline with wooden boat, Wooden boat carrying a Misykat flag

### Community 56 - "Passenger Bus Artwork"
Cohesion: 0.67
Nodes (3): Red passenger bus cutout, Central passenger doors, Passenger transport bus

### Community 57 - "Misykat Brand Logo"
Cohesion: 0.67
Nodes (3): Misykat Group gold logo, Misykat Group, Gold pointed arch enclosing a dark diamond

### Community 58 - "Nighttime Qatar Waterfront"
Cohesion: 0.67
Nodes (3): Illuminated high-rise skyline, Night waterfront city photograph, Traditional wooden boats

### Community 59 - "Qatar Architecture Collage"
Cohesion: 0.67
Nodes (3): Architectural skyline collage, Modern city skyline with high-rise towers, Sculptural architecture with layered discs and curved towers

### Community 60 - "Static About Waterfront"
Cohesion: 0.67
Nodes (3): Modern waterfront high-rise skyline, Waterfront photograph with modern skyline and wooden boat, Traditional wooden boat on blue water

### Community 61 - "Vite Logo Artwork"
Cohesion: 0.67
Nodes (3): Blue to purple inverted triangle, Yellow to orange lightning bolt, Vite logo

## Ambiguous Edges - Review These
- `Midtrans payment gateway` → `Legacy Xendit QRIS documentation`  [AMBIGUOUS]
  API_Endpoints_Frontend.md · relation: conceptually_related_to
- `StandardResultsSetPagination` → `Legacy results-array pagination`  [AMBIGUOUS]
  API_Endpoints_Frontend.md · relation: conceptually_related_to
- `Package stage transition change` → `Sequential Visa Only progress`  [AMBIGUOUS]
  diff.txt · relation: conceptually_related_to

## Knowledge Gaps
- **347 isolated node(s):** `$schema`, `style`, `rsc`, `tsx`, `config` (+342 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 380 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `Midtrans payment gateway` and `Legacy Xendit QRIS documentation`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `StandardResultsSetPagination` and `Legacy results-array pagination`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Package stage transition change` and `Sequential Visa Only progress`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **Why does `react` connect `App Providers and Maps` to `Admin Actions and Dialogs`, `Page Routing and Navigation`, `Customer Filters and Search`, `Refund Lists and Pagination`, `Guest Registration and Check-in`, `Authenticated API and Stores`, `Radix Controls and Primitives`, `Jamaah Hooks and Types`, `Departure Payments and Currency`, `Admin Sidebar and Tooltips`, `Package Metadata and Linting`, `Admin Authentication and Navigation`, `Admin Forms and Details`, `Guest Tracking and Tickets`, `Service and Invoice Forms`, `Departure Scheduling and Activity`, `Latest Information Management`, `Settings and Address Search`, `Dynamic Form Input Controls`, `Visa Administration and Types`, `Payment Review and Filters`, `Tables and Row Selection`, `Dropdown Menu Primitives`, `Sheet and Sidebar Panels`, `Bus Management and Capacity`, `Dynamic Payment Detail Display`, `Dashboard Reports and Revenue`, `Departure Waves and Tables`, `Manual Jamaah Registration`, `Grouped Action Menus`, `Bus Seat Maps`, `Staff Forms and Details`, `Guest Visa Payment`?**
  _High betweenness centrality (0.145) - this node is a cross-community bridge._
- **Why does `lucide-react` connect `Settings and Address Search` to `Admin Actions and Dialogs`, `Page Routing and Navigation`, `Customer Filters and Search`, `Refund Lists and Pagination`, `Guest Registration and Check-in`, `Authenticated API and Stores`, `Radix Controls and Primitives`, `Departure Payments and Currency`, `Admin Sidebar and Tooltips`, `Package Metadata and Linting`, `Admin Authentication and Navigation`, `Admin Forms and Details`, `Guest Tracking and Tickets`, `Service and Invoice Forms`, `Departure Scheduling and Activity`, `Latest Information Management`, `Dynamic Form Input Controls`, `Visa Administration and Types`, `Payment Review and Filters`, `Tables and Row Selection`, `Dropdown Menu Primitives`, `Sheet and Sidebar Panels`, `Bus Management and Capacity`, `Dynamic Payment Detail Display`, `Dashboard Reports and Revenue`, `Departure Waves and Tables`, `Manual Jamaah Registration`, `Staff Forms and Details`, `Guest Visa Payment`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Why does `Button()` connect `Admin Actions and Dialogs` to `Customer Filters and Search`, `Refund Lists and Pagination`, `Radix Controls and Primitives`, `Departure Payments and Currency`, `Admin Sidebar and Tooltips`, `Admin Authentication and Navigation`, `Admin Forms and Details`, `Service and Invoice Forms`, `Departure Scheduling and Activity`, `Latest Information Management`, `Settings and Address Search`, `Dynamic Form Input Controls`, `Visa Administration and Types`, `Payment Review and Filters`, `Tables and Row Selection`, `Sheet and Sidebar Panels`, `Bus Management and Capacity`, `Departure Waves and Tables`, `Staff Forms and Details`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **What connects `$schema`, `style`, `rsc` to the rest of the system?**
  _347 weakly-connected nodes found - possible documentation gaps or missing edges._