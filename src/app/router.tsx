import { BrowserRouter, Route, Routes } from "react-router-dom";
import Home from "../pages/guest/Home";
import LoginPage from "../pages/admin/auth/LoginPage";

export default function Router() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admin">
          <Route path="login" element={<LoginPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
