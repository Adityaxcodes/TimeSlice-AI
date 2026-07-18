import { create } from "zustand";
import { apiClient } from "../lib/api-client";

export interface TimeSlice {
  id: string;
  process_id: string;
  start_time: string;
  end_time: string;
  duration_hours: number;
  status: string;
  reflection: string | null;
  progress_gained: number;
  process_name?: string;
}

interface SchedulerStore {
  slices: TimeSlice[];
  isLoading: boolean;
  error: string | null;
  fetchSlices: () => Promise<void>;
  generateSchedule: (quantumHours: number, availableHours: number, policyName: string) => Promise<void>;
}

export const useSchedulerStore = create<SchedulerStore>((set) => ({
  slices: [],
  isLoading: false,
  error: null,

  fetchSlices: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await apiClient.get("/scheduler/slices");
      set({ slices: response.data, isLoading: false });
    } catch (err: any) {
      set({ error: err.message || "Failed to fetch scheduled slices", isLoading: false });
    }
  },

  generateSchedule: async (quantumHours, availableHours, policyName) => {
    set({ isLoading: true, error: null });
    try {
      const response = await apiClient.post("/scheduler/schedule", {
        quantum_hours: quantumHours,
        available_hours: availableHours,
        policy_name: policyName,
      });
      set({ slices: response.data, isLoading: false });
    } catch (err: any) {
      const errMsg = err.response?.data?.detail || err.message || "Failed to generate schedule";
      set({ error: errMsg, isLoading: false });
      throw err;
    }
  },
}));
