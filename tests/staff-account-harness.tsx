// Component QA only: product guard currently denies account routes to Staff.
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import StaffForm from "../src/pages/admin/sections/staff/form";
import "../src/index.css";

createRoot(document.getElementById("root")!).render(<BrowserRouter><Routes>
  <Route path="/__qa/staff-form" element={<StaffForm />} />
  <Route path="/admin/dashboard" element={<p>QA: akun berhasil disimpan</p>} />
</Routes></BrowserRouter>);
