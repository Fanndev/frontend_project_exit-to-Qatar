import type { LucideIcon } from "lucide-react";
import {
  BanknoteArrowDown,
  BarChart3,
  Bus,
  FileText,
  Home,
  IdCardLanyard,
  Luggage,
  MessageCircleHeart,
  Newspaper,
  PersonStanding,
  PlaneTakeoff,
  RotateCcw,
  Settings,
  ShieldAlert,
} from "lucide-react";
import type { IconName } from "./navigation";

export const navigationIcons: Record<IconName, LucideIcon> = {
  dashboard: Home,
  report: BarChart3,
  feedback: MessageCircleHeart,
  package: Luggage,
  news: Newspaper,
  jamaah: PersonStanding,
  bus: Bus,
  departure: PlaneTakeoff,
  blacklist: ShieldAlert,
  payment: BanknoteArrowDown,
  receipt: FileText,
  refund: RotateCcw,
  staff: IdCardLanyard,
  settings: Settings,
};
