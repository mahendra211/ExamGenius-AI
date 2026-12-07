
import { Lightbulb, Sparkles } from "lucide-react";

interface InsightCardProps {
  title?: string;
  insight: string;
  suggestion?: string;
}

export default function InsightCard({
  title = "AI Insight",
  insight,
  suggestion,
}: InsightCardProps) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-blue-200/60 bg-gradient-to-br from-blue-50 to-indigo-50 p-4 shadow-sm dark:border-blue-900/60 dark:from-blue-950/30 dark:to-indigo-950/30">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300">
          <Lightbulb size={21} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-2 flex items-center gap-2">
            <h3 className="text-sm font-semibold text-blue-950 dark:text-blue-200">
              {title}
            </h3>
            <Sparkles size={14} className="text-blue-600 dark:text-blue-400" />
          </div>

          <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">
            {insight}
          </p>

          {suggestion && (
            <p className="mt-3 border-t border-blue-200/70 pt-3 text-xs font-medium text-blue-800 dark:border-blue-800/60 dark:text-blue-300">
              Suggested action: {suggestion}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
