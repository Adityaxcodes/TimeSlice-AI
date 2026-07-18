import { useEffect } from "react";
import { Play, Pause, Clock } from "lucide-react";
import { useProcessStore } from "../../stores/process-store";

export function ProcessCards() {
  const { processes, isLoading, fetchProcesses, pauseProcess, resumeProcess } = useProcessStore();

  useEffect(() => {
    fetchProcesses();
  }, [fetchProcesses]);

  const activeProcesses = processes.filter((p) => p.status === "Active" || p.status === "Paused").slice(0, 4);

  return (
    <div>
      <h3 className="text-sm font-semibold text-foreground mb-6">
        Running Processes
      </h3>
      
      {isLoading ? (
        <p className="text-xs text-muted-foreground">Loading active processes...</p>
      ) : activeProcesses.length === 0 ? (
        <p className="text-xs text-muted-foreground">No active processes. Add some under Processes tab!</p>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          {activeProcesses.map((process) => (
            <div
              key={process.id}
              className="bg-card border border-border rounded-xl p-5 hover:border-primary/30 transition-colors"
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h4 className="text-sm font-semibold text-foreground mb-1 truncate max-w-[150px]">
                    {process.name}
                  </h4>
                  <div
                    className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium ${
                      process.status === "Active"
                        ? "bg-emerald-400/10 text-emerald-400"
                        : "bg-amber-400/10 text-amber-400"
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                    {process.status}
                  </div>
                </div>
                <button 
                  onClick={() => process.status === "Active" ? pauseProcess(process.id) : resumeProcess(process.id)}
                  className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                >
                  {process.status === "Active" ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Progress Bar */}
              <div className="mb-4">
                <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all"
                    style={{ width: `${process.progress}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {process.progress}% Complete
                </p>
              </div>

              {/* Metrics */}
              <div className="space-y-2 mb-4 pb-4 border-t border-border pt-4">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Attention Debt</span>
                  <span className="font-semibold text-foreground">
                    {process.attentionDebt}h
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Est. Effort
                  </span>
                  <span className="font-semibold text-foreground">
                    {process.estimatedEffort}h
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Deadline</span>
                  <span className="font-semibold text-foreground truncate max-w-[90px]">
                    {new Date(process.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
