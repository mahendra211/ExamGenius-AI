
"use client";

import { useEffect, useState } from "react";
import {
  Copy,
  FileText,
  Loader2,
  RefreshCw,
  Layers,
  CheckCircle2,
  AlertCircle,
  Download,
} from "lucide-react";

type Exam = {
  id: number;
  title: string;
  subject: string;
  total_marks: number;
  question_count: number;
};

type ExamSet = {
  id: number;
  exam_id: number;
  set_name: string;
  content: string;
  quality_report?: {
    quality_score?: number;
    status?: string;
    issues?: string[];
  } | null;
  created_at?: string;
};

export default function ExamSetsPage() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExam, setSelectedExam] = useState("");
  const [sets, setSets] = useState<ExamSet[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const API = "http://localhost:8000";

  useEffect(() => {
    loadExams();
  }, []);

  async function loadExams() {
    try {
      const response = await fetch(`${API}/api/exams`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to load examinations.");
      }

      setExams(data.exams || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect to backend."
      );
    }
  }

  async function loadSets(examId: string) {
    if (!examId) {
      setSets([]);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API}/api/exams/${examId}/sets`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Failed to load examination sets."
        );
      }

      // Backend returns the saved versions in data.exam_sets
      setSets(data.exam_sets || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not load examination sets."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleExamChange(examId: string) {
    setSelectedExam(examId);
    setSets([]);
    setError("");
    setSuccess("");

    if (examId) {
      await loadSets(examId);
    }
  }

  async function generateSet(setName: string) {
    if (!selectedExam) {
      setError("Please select an examination first.");
      return;
    }

    if (sets.some((item) => item.set_name === setName)) {
      setError(`${setName} already exists.`);
      return;
    }

    setGenerating(setName);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API}/api/exams/${selectedExam}/sets`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            set_name: setName,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || `Failed to generate ${setName}.`
        );
      }

      setSuccess(`${setName} generated and saved successfully!`);

      await loadSets(selectedExam);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Set generation failed."
      );
    } finally {
      setGenerating("");
    }
  }

  async function copyContent(content: string) {
    try {
      await navigator.clipboard.writeText(content);
      setSuccess("Examination paper copied successfully!");
      setError("");
    } catch {
      setError("Could not copy the examination paper.");
    }
  }

  function downloadContent(setName: string, content: string) {
    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${setName.replaceAll(" ", "_")}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  const setNames = ["Set A", "Set B", "Set C"];

  return (
    <div className="space-y-8 p-6">
      <div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-3">
            <Layers className="h-7 w-7 text-primary" />
          </div>

          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Multiple Examination Versions
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Generate alternative examination papers with AI.
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-xl border bg-card p-6">
        <div>
          <h2 className="text-lg font-semibold">
            Select Examination
          </h2>

          <p className="text-sm text-muted-foreground">
            Choose an existing examination to generate alternative sets.
          </p>
        </div>

        <select
          value={selectedExam}
          onChange={(e) => handleExamChange(e.target.value)}
          className="w-full rounded-lg border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">Select an examination</option>

          {exams.map((exam) => (
            <option key={exam.id} value={exam.id}>
              #{exam.id} - {exam.title}
            </option>
          ))}
        </select>

        {selectedExam && (
          <div className="grid gap-3 sm:grid-cols-3">
            {(() => {
              const exam = exams.find(
                (item) => item.id === Number(selectedExam)
              );

              if (!exam) return null;

              return (
                <>
                  <div className="rounded-lg bg-muted/50 p-4">
                    <p className="text-xs text-muted-foreground">
                      Subject
                    </p>
                    <p className="mt-1 font-semibold">
                      {exam.subject}
                    </p>
                  </div>

                  <div className="rounded-lg bg-muted/50 p-4">
                    <p className="text-xs text-muted-foreground">
                      Total Marks
                    </p>
                    <p className="mt-1 font-semibold">
                      {exam.total_marks}
                    </p>
                  </div>

                  <div className="rounded-lg bg-muted/50 p-4">
                    <p className="text-xs text-muted-foreground">
                      Questions
                    </p>
                    <p className="mt-1 font-semibold">
                      {exam.question_count}
                    </p>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-600">
          <AlertCircle className="h-5 w-5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-lg border border-green-500/30 bg-green-500/5 p-4 text-sm text-green-600">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          {success}
        </div>
      )}

      {selectedExam && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold">
              Generate Examination Sets
            </h2>

            <p className="text-sm text-muted-foreground">
              Create up to three alternative versions of your examination.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {setNames.map((setName) => {
              const exists = sets.some(
                (item) => item.set_name === setName
              );

              const isGenerating = generating === setName;

              return (
                <div
                  key={setName}
                  className="space-y-4 rounded-xl border bg-card p-5"
                >
                  <div className="flex items-center justify-between">
                    <div className="rounded-lg bg-primary/10 p-3">
                      <FileText className="h-6 w-6 text-primary" />
                    </div>

                    {exists && (
                      <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-medium text-green-600">
                        Generated
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-xl font-bold">
                      {setName}
                    </h3>

                    <p className="text-sm text-muted-foreground">
                      {exists
                        ? "This examination version is saved."
                        : "Generate an alternative question paper."}
                    </p>
                  </div>

                  <button
                    onClick={() => generateSet(setName)}
                    disabled={!!generating || exists || loading}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : exists ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Already Generated
                      </>
                    ) : (
                      <>
                        <RefreshCw className="h-4 w-4" />
                        Generate {setName}
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {selectedExam && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">
                Generated Examination Papers
              </h2>

              <p className="text-sm text-muted-foreground">
                View and manage your saved examination versions.
              </p>
            </div>

            <button
              onClick={() => loadSets(selectedExam)}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border p-10 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              Loading examination sets...
            </div>
          ) : sets.length === 0 ? (
            <div className="rounded-xl border border-dashed p-10 text-center">
              <FileText className="mx-auto h-10 w-10 text-muted-foreground" />

              <h3 className="mt-3 font-semibold">
                No examination versions yet
              </h3>

              <p className="mt-1 text-sm text-muted-foreground">
                Generate Set A, Set B, or Set C to get started.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sets.map((item) => (
                <div
                  key={item.id}
                  className="space-y-4 rounded-xl border bg-card p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold">
                        {item.set_name}
                      </h3>

                      <p className="text-xs text-muted-foreground">
                        Examination ID: {item.exam_id}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => copyContent(item.content)}
                        className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted"
                      >
                        <Copy className="h-4 w-4" />
                        Copy
                      </button>

                      <button
                        onClick={() =>
                          downloadContent(item.set_name, item.content)
                        }
                        className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted"
                      >
                        <Download className="h-4 w-4" />
                        Download
                      </button>
                    </div>
                  </div>

                  {item.quality_report && (
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="text-sm font-semibold">
                        Quality Score:{" "}
                        {item.quality_report.quality_score ?? "Not available"}
                        {item.quality_report.quality_score !== undefined
                          ? "%"
                          : ""}
                      </p>

                      {item.quality_report.issues &&
                        item.quality_report.issues.length > 0 && (
                          <ul className="mt-2 list-inside list-disc text-xs text-muted-foreground">
                            {item.quality_report.issues.map((issue, index) => (
                              <li key={index}>{issue}</li>
                            ))}
                          </ul>
                        )}
                    </div>
                  )}

                  <pre className="max-h-[500px] overflow-auto whitespace-pre-wrap rounded-lg bg-muted/50 p-4 text-sm leading-6">
                    {item.content}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!selectedExam && (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <Layers className="mx-auto h-10 w-10 text-muted-foreground" />

          <h3 className="mt-3 font-semibold">
            Select an examination to continue
          </h3>

          <p className="mt-1 text-sm text-muted-foreground">
            Your saved examinations will appear in the selection above.
          </p>
        </div>
      )}
    </div>
  );
}
