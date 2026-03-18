import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Router from "./app/router";
import { TooltipProvider } from "./components/ui/tooltip";
import AppProvider from "./app/provider";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProvider>
      <Router />
    </AppProvider>
  </StrictMode>,
);
