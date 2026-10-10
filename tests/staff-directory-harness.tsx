// Component-only fixture: Staff is currently denied /admin/staffs by the dev guard.
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import AccountDirectory from "../src/pages/admin/sections/staff/AccountDirectory";
import "../src/index.css";
createRoot(document.getElementById("root")!).render(
  <BrowserRouter><main className="p-4"><AccountDirectory /></main></BrowserRouter>,
);
