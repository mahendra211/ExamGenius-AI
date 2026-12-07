
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardCheck, Search, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface Exam {
  id: number;
  title: string;
  subject?: string;
  total_marks?: number;
  status?: string;
}

export default function EvaluationPage() {
  const router = useRouter();

  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadExams() {
      try {
        const response = await apiFetch(
          "http://localhost:8000/api/exams"
        );

        if (!response.ok) {
          throw new Error("Failed to load examinations.");
        }

        const data = await response.json();
        setExams(data.exams || []);
      } catch {
        setError(
          "Could not connect to the backend. Please check that it is running."
        );
      } finally {
        setLoading(false);
      }
    }

    loadExams();
  }, []);

  const filteredExams = exams.filter((exam) =>
    `${exam.title} ${exam.subject || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Examination Evaluation</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review student submissions and manage AI-assisted evaluations.
        </p>
      </div>

      <div className="rounded-xl border p-5">
        <div className="flex items-center gap-3">
          <ClipboardCheck className="h-8 w-8 text-primary" />
          <div>
            <p className="text-sm text-muted-foreground">
              Available examinations
            </p>
            <p className="text-2xl font-bold">{exams.length}</p>
          </div>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search examinations..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border bg-background py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Loading examinations...</span>
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-300 p-4 text-sm text-red-600">
          {error}
        </div>
      ) : filteredExams.length === 0 ? (
        <div className="rounded-xl border p-10 text-center">
          <ClipboardCheck className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
          <p className="font-medium">No examinations found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create an examination first, or try another search.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredExams.map((exam) => (
            <div
              key={exam.id}
              className="flex flex-col justify-between gap-4 rounded-xl border p-5 sm:flex-row sm:items-center"
            >
              <div>
                <h2 className="font-semibold">{exam.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {exam.subject || "General"} · {exam.total_marks ?? 0} marks
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Status: {exam.status || "Available"}
                </p>
              </div>

              <button
                onClick={() =>
                  router.push(`/teacher/examinations/${exam.id}`)
                }
                className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Open Evaluation
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
