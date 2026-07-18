import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, AlertCircle } from "lucide-react";
import { useSchedulerStore } from "../stores/scheduler-store";
import { useProcessStore } from "../stores/process-store";

const hours = Array.from({ length: 14 }, (_, i) => i + 7); // 7AM to 8PM
const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function getWeekDates(baseDate: Date): Date[] {
  const start = new Date(baseDate);
  const day = start.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  start.setDate(start.getDate() + diff);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

function formatDateKey(date: Date): string {
  // Safe ISO local date string parsing
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60 * 1000);
  return localDate.toISOString().split("T")[0];
}

export function CalendarPage() {
  const { slices, isLoading: schedulerLoading, error: schedulerError, fetchSlices, generateSchedule } = useSchedulerStore();
  const { processes, fetchProcesses } = useProcessStore();
  
  const [currentDate, setCurrentDate] = useState(new Date("2026-07-07"));
  const [quantumHours, setQuantumHours] = useState(1.5);
  const [availableHours, setAvailableHours] = useState(8.0);
  const [policyName, setPolicyName] = useState("Round Robin");
  const [showConfig, setShowConfig] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const weekDates = getWeekDates(currentDate);

  useEffect(() => {
    fetchSlices();
    fetchProcesses();
  }, [fetchSlices, fetchProcesses]);

  const goToPrevWeek = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - 7);
    setCurrentDate(d);
  };

  const goToNextWeek = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + 7);
    setCurrentDate(d);
  };

  const handleGenerate = async () => {
    setScheduleError(null);
    try {
      await generateSchedule(quantumHours, availableHours, policyName);
    } catch (err: any) {
      setScheduleError(err.message || "Failed to generate schedule");
    }
  };

  const getProcessName = (procId: string) => {
    const proc = processes.find((p) => p.id === procId);
    return proc ? proc.name : "Unknown Process";
  };

  return (
    <div className="p-8 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-semibold text-foreground">Calendar</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Execution Windows & Time Slices
          </p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowConfig(!showConfig)}
            className="px-4 py-2.5 rounded-lg text-sm font-semibold border border-border text-foreground hover:bg-muted transition-colors"
          >
            Schedule Config
          </button>
          
          <button
            onClick={handleGenerate}
            disabled={schedulerLoading}
            className="px-4 py-2.5 rounded-lg text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${schedulerLoading ? "animate-spin" : ""}`} />
            Generate Schedule
          </button>

          <div className="flex items-center gap-3 ml-2">
            <button
              onClick={goToPrevWeek}
              className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-sm font-medium text-foreground min-w-[180px] text-center">
              {weekDates[0].toLocaleDateString("en-US", { month: "long", day: "numeric" })}
              {" – "}
              {weekDates[6].toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
            </span>
            <button
              onClick={goToNextWeek}
              className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Config Panel */}
      {showConfig && (
        <div className="mb-6 p-4 bg-card border border-border rounded-xl grid grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase mb-1">Time Quantum (hours)</label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="4.0"
              value={quantumHours}
              onChange={(e) => setQuantumHours(parseFloat(e.target.value))}
              className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase mb-1">Available Hours (total)</label>
            <input
              type="number"
              step="1.0"
              min="1.0"
              max="40.0"
              value={availableHours}
              onChange={(e) => setAvailableHours(parseFloat(e.target.value))}
              className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase mb-1">Scheduler Policy</label>
            <select
              value={policyName}
              onChange={(e) => setPolicyName(e.target.value)}
              className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="Round Robin">Round Robin</option>
              <option value="Priority">Priority</option>
            </select>
          </div>
        </div>
      )}

      {/* Error display */}
      {(schedulerError || scheduleError) && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-3 text-sm text-red-400">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p>{scheduleError || schedulerError}</p>
        </div>
      )}

      {/* Calendar Grid */}
      <div className="flex-1 bg-card border border-border rounded-xl overflow-hidden flex flex-col">
        {/* Day Headers */}
        <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b border-border">
          <div className="p-3"></div>
          {weekDates.map((date, idx) => {
            const isToday = formatDateKey(date) === formatDateKey(new Date());
            return (
              <div
                key={idx}
                className={`p-3 text-center border-l border-border ${isToday ? "bg-primary/5" : ""}`}
              >
                <p className="text-xs text-muted-foreground">{dayNames[idx]}</p>
                <p
                  className={`text-sm font-semibold mt-0.5 ${
                    isToday ? "text-primary" : "text-foreground"
                  }`}
                >
                  {date.getDate()}
                </p>
              </div>
            );
          })}
        </div>

        {/* Time Grid */}
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-[60px_repeat(7,1fr)] relative">
            {hours.map((hour) => (
              <div key={hour} className="contents">
                {/* Time Label */}
                <div className="h-16 flex items-start justify-end pr-3 pt-1">
                  <span className="text-xs text-muted-foreground">
                    {hour.toString().padStart(2, "0")}:00
                  </span>
                </div>
                {/* Day Cells */}
                {weekDates.map((date, dayIdx) => {
                  const dateKey = formatDateKey(date);
                  
                  // Filter slices belonging to this day and this starting hour
                  const hourSlices = slices.filter((s) => {
                    const sDate = new Date(s.start_time);
                    const localDateKey = formatDateKey(sDate);
                    return localDateKey === dateKey && sDate.getHours() === hour;
                  });

                  return (
                    <div
                      key={dayIdx}
                      className="h-16 border-l border-t border-border relative"
                    >
                      {hourSlices.map((slice) => {
                        const sDate = new Date(slice.start_time);
                        const startMin = sDate.getMinutes();
                        const topOffset = (startMin / 60) * 64; // height of cell is 64px (h-16)

                        return (
                          <div
                            key={slice.id}
                            className="absolute left-1 right-1 rounded-md px-2 py-1 bg-primary/20 border border-primary/30 z-10 overflow-hidden"
                            style={{
                              top: `${topOffset}px`,
                              height: `${slice.duration_hours * 64 - 8}px`,
                            }}
                          >
                            <p className="text-xs font-semibold text-primary truncate">
                              {getProcessName(slice.process_id)}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {sDate.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: false })} · {slice.duration_hours}h
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
