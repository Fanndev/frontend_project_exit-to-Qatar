import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import ServiceForm from "../src/pages/admin/sections/services/form";
import AdminServicePage from "../src/pages/admin/sections/services/page";
import ManageVariants from "../src/pages/admin/sections/services/ManageVariants";
import api from "../src/services/axios";
import "../src/index.css";

function VariantHarness() {
  const [data, setData] = useState<any>(null);
  useEffect(() => { void api.get("/v1/paket/42/").then(response => setData(response.data)); }, []);
  return data && <ManageVariants packageId="42" packageType={data.package_type} variants={data.variants} onUpdate={() => {}} />;
}
const view = new URLSearchParams(location.search).get("view");
createRoot(document.getElementById("root")!).render(<BrowserRouter>
  {view === "variant" ? <VariantHarness /> : view === "form" ? <ServiceForm /> : <AdminServicePage />}
  <ToastContainer />
</BrowserRouter>);
