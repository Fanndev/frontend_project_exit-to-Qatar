import { createContext, useContext } from "react";

export interface DemoTask {
  id: string; title: string; message: string; assignedTo: number; assignedBy: string;
  createdAt: string; deadline: string | null; readAt: string | null; completedAt: string | null;
}
export const DemoTaskContext = createContext<{
  role: "admin" | "staff"; tasks: DemoTask[]; loading: boolean; error: string | null;
  refresh: () => Promise<void>;
  create: (data: { title: string; message: string; assignedTo: number; deadline: string }) => Promise<void>;
  markRead: (id: string) => Promise<void>; complete: (id: string) => Promise<void>;
} | null>(null);

export function useDemoTasks() { return useContext(DemoTaskContext); }
