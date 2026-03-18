import type React from "react";
import { TooltipProvider } from "../components/ui/tooltip";

export default function AppProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return <TooltipProvider>{children}</TooltipProvider>;
}
