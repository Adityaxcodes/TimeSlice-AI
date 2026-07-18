import { create } from "zustand";
import { apiClient } from "../lib/api-client";

export type ProcessStatus = "Created" | "Active" | "Paused" | "Completed" | "Archived";

export interface Process {
  id: string;
  name: string;
  description: string;
  goal: string;
  deadline: string;
  priority: number;
  estimatedEffort: number; // hours
  status: ProcessStatus;
  progress: number;
  attentionDebt: number; // hours
  attentionEquity: number; // hours
  notes: string;
  createdAt: string;
  updatedAt: string;
}

interface ProcessStore {
  processes: Process[];
  isLoading: boolean;
  error: string | null;
  fetchProcesses: () => Promise<void>;
  addProcess: (process: Omit<Process, "id" | "createdAt" | "updatedAt" | "progress" | "attentionDebt" | "attentionEquity">) => Promise<void>;
  updateProcess: (id: string, updates: Partial<Process>) => Promise<void>;
  deleteProcess: (id: string) => Promise<void>;
  pauseProcess: (id: string) => Promise<void>;
  resumeProcess: (id: string) => Promise<void>;
  archiveProcess: (id: string) => Promise<void>;
  getProcessById: (id: string) => Process | undefined;
}

const mapFromBackend = (proc: any): Process => ({
  id: proc.id,
  name: proc.name,
  description: proc.description,
  goal: proc.goal,
  deadline: proc.deadline,
  priority: proc.priority,
  estimatedEffort: proc.estimated_effort_hours,
  status: proc.status,
  progress: Math.round(proc.progress * 100),
  attentionDebt: proc.attention_debt,
  attentionEquity: proc.attention_equity,
  notes: proc.description || "",
  createdAt: proc.created_at,
  updatedAt: proc.updated_at,
});

const mapToBackend = (proc: Partial<Process>): any => {
  const result: any = {};
  if (proc.name !== undefined) result.name = proc.name;
  if (proc.description !== undefined) result.description = proc.description;
  if (proc.goal !== undefined) result.goal = proc.goal;
  if (proc.priority !== undefined) result.priority = proc.priority;
  if (proc.deadline !== undefined) result.deadline = proc.deadline;
  if (proc.estimatedEffort !== undefined) result.estimated_effort_hours = proc.estimatedEffort;
  if (proc.status !== undefined) result.status = proc.status;
  if (proc.progress !== undefined) result.progress = proc.progress / 100.0;
  if (proc.attentionDebt !== undefined) result.attention_debt = proc.attentionDebt;
  if (proc.attentionEquity !== undefined) result.attention_equity = proc.attentionEquity;
  return result;
};

export const useProcessStore = create<ProcessStore>((set, get) => ({
  processes: [],
  isLoading: false,
  error: null,

  fetchProcesses: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await apiClient.get("/processes");
      const mapped = response.data.map(mapFromBackend);
      set({ processes: mapped, isLoading: false });
    } catch (err: any) {
      set({ error: err.message || "Failed to fetch processes", isLoading: false });
    }
  },

  addProcess: async (processData) => {
    try {
      const backendPayload = {
        name: processData.name,
        description: processData.description,
        goal: processData.goal,
        priority: processData.priority,
        deadline: new Date(processData.deadline).toISOString(),
        estimated_effort_hours: processData.estimatedEffort,
      };
      const response = await apiClient.post("/processes", backendPayload);
      const newProcess = mapFromBackend(response.data);
      set((state) => ({ processes: [...state.processes, newProcess] }));
    } catch (err: any) {
      set({ error: err.message || "Failed to add process" });
      throw err;
    }
  },

  updateProcess: async (id, updates) => {
    try {
      const backendPayload = mapToBackend(updates);
      const response = await apiClient.put(`/processes/${id}`, backendPayload);
      const updated = mapFromBackend(response.data);
      set((state) => ({
        processes: state.processes.map((p) => (p.id === id ? updated : p)),
      }));
    } catch (err: any) {
      set({ error: err.message || "Failed to update process" });
      throw err;
    }
  },

  deleteProcess: async (id) => {
    try {
      await apiClient.delete(`/processes/${id}`);
      set((state) => ({
        processes: state.processes.filter((p) => p.id !== id),
      }));
    } catch (err: any) {
      set({ error: err.message || "Failed to delete process" });
      throw err;
    }
  },

  pauseProcess: async (id) => {
    await get().updateProcess(id, { status: "Paused" });
  },

  resumeProcess: async (id) => {
    await get().updateProcess(id, { status: "Active" });
  },

  archiveProcess: async (id) => {
    await get().updateProcess(id, { status: "Archived" });
  },

  getProcessById: (id) => {
    return get().processes.find((p) => p.id === id);
  },
}));
