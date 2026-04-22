import { TooltipProvider } from "../components/ui/tooltip";
import "react-toastify/dist/ReactToastify.css";
import { ToastContainer } from "react-toastify";
import type React from "react";

export default function AppProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <TooltipProvider>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        style={{ zIndex: 99999 }}
      />
      {children}
    </TooltipProvider>
  );
}
