
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import {
  BookOpen,
  Clock,
  FileText,
  RefreshCw,
  Search,
  AlertCircle,
  CheckCircle2,
  Eye,
  ArrowUpRight,
  Trash2,
  ClipboardList,
} from "lucide-react";

interface Exam {
  id: number;
  title: string;
  subject: string;
  topic: string | null;
  question_type: string | null;
  difficulty: string | null;
  total_marks: number;
  question_count: number;
  duration_minutes: number;
  status: string;
  created_at: string;
}

export default function ExaminationsPage() {
  const router = useRouter();

  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchExams = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiFetch("http://localhost:8000/api/exams");

      if (!response.ok) {
        throw new Error("Failed to fetch examinations.");
      }

      const data = await response.json();
      setExams(data.exams ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading examinations."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  const filteredExams = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    return exams.filter((exam) =>
      `${exam.title} ${exam.subject} ${exam.topic ?? ""}`
        .toLowerCase()
        .includes(searchTerm)
    );
  }, [exams, search]);

  const draftCount = exams.filter(
    (exam) => exam.status.toLowerCase() === "draft"
  ).length;

  const publishedCount = exams.filter(
    (exam) => exam.status.toLowerCase() === "published"
  ).length;

  const viewExam = (examId: number) => {
    router.push(`/teacher/examinations/${examId}`);
  };

  const deleteDraft = async (exam: Exam) => {
    if (exam.status.toLowerCase() !== "draft") {
      setError("Only draft examinations can be deleted.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${exam.title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeletingId(exam.id);
      setError("");

      const response = await apiFetch(
        `http://localhost:8000/api/exams/${exam.id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to delete examination.");
      }

      setExams((current) =>
        current.filter((item) => item.id !== exam.id)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while deleting the examination."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status.toLowerCase()) {
      case "published":
        return "bg-green-500/10 text-green-600";
      case "draft":
        return "bg-amber-500/10 text-amber-600";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const formatDate = (date: string) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return date;

    return parsedDate.toLocaleDateString();
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-muted-foreground">
            <BookOpen className="h-4 w-4" />
            Teacher Workspace
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            Examinations
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Manage, search, and review your generated examinations.
          </p>
        </div>

        <button
          onClick={fetchExams}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </button>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Total Examinations
            </p>
            <FileText className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-3 text-3xl font-bold">{exams.length}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            All saved examinations
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Draft Examinations
            </p>
            <Clock className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-3 text-3xl font-bold">{draftCount}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Awaiting teacher approval
          </p>
        </div>

        <div className="rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Published Examinations
            </p>
            <CheckCircle2 className="h-5 w-5 text-green-500" />
          </div>
          <p className="mt-3 text-3xl font-bold">{publishedCount}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Available to students
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-xl">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by examination title, subject, or topic..."
          className="w-full rounded-xl border bg-background py-3 pl-10 pr-4 text-sm outline-none transition focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {/* Saved Examinations */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">
              Saved Examinations
            </h2>
            <p className="text-sm text-muted-foreground">
              {filteredExams.length} examination
              {filteredExams.length === 1 ? "" : "s"} found
            </p>
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl border p-12 text-center text-muted-foreground">
            <RefreshCw className="mx-auto mb-3 h-6 w-6 animate-spin" />
            Loading examinations...
          </div>
        ) : filteredExams.length === 0 ? (
          <div className="rounded-2xl border border-dashed p-12 text-center">
            <ClipboardList className="mx-auto mb-4 h-10 w-10 text-muted-foreground" />

            <h3 className="font-semibold">
              {search
                ? "No matching examinations"
                : "No examinations found"}
            </h3>

            <p className="mt-2 text-sm text-muted-foreground">
              {search
                ? "Try searching with another title, subject, or topic."
                : "Generate and save an examination to see it here."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredExams.map((exam) => (
              <article
                key={exam.id}
                className="rounded-2xl border bg-card p-5 transition hover:border-primary/40 hover:shadow-sm"
              >
                {/* Card Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="flex min-w-0 gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                      <FileText className="h-6 w-6 text-primary" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="break-words font-semibold">
                          {exam.title}
                        </h3>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${getStatusStyle(
                            exam.status
                          )}`}
                        >
                          {exam.status}
                        </span>
                      </div>

                      <p className="mt-1 text-sm text-muted-foreground">
                        {exam.subject}
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Topic: {exam.topic || "Not specified"}
                      </p>
                    </div>
                  </div>

                  <span className="text-xs text-muted-foreground">
                    Exam #{exam.id}
                  </span>
                </div>

                {/* Exam Details */}
                <div className="mt-5 grid grid-cols-2 gap-4 border-t pt-4 sm:grid-cols-4">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Questions
                    </p>
                    <p className="mt-1 font-semibold">
                      {exam.question_count}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      Total Marks
                    </p>
                    <p className="mt-1 font-semibold">
                      {exam.total_marks}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      Duration
                    </p>
                    <p className="mt-1 font-semibold">
                      {exam.duration_minutes} min
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      Difficulty
                    </p>
                    <p className="mt-1 font-semibold">
                      {exam.difficulty || "Not specified"}
                    </p>
                  </div>
                </div>

                {/* Metadata */}
                <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <span className="rounded-lg bg-muted px-3 py-1.5">
                    {exam.question_type || "Mixed"} Questions
                  </span>

                  <span className="rounded-lg bg-muted px-3 py-1.5">
                    Created: {formatDate(exam.created_at)}
                  </span>
                </div>

                {/* Actions */}
                <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t pt-4">
                  {exam.status.toLowerCase() === "draft" && (
                    <button
                      onClick={() => deleteDraft(exam)}
                      disabled={deletingId === exam.id}
                      className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-3 py-2 text-xs font-medium text-red-600 transition hover:bg-red-500/10 disabled:opacity-50"
                    >
                      {deletingId === exam.id ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                      {deletingId === exam.id ? "Deleting..." : "Delete Draft"}
                    </button>
                  )}

                  <button
                    onClick={() => viewExam(exam.id)}
                    className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground transition hover:opacity-90"
                  >
                    <Eye className="h-4 w-4" />
                    View Examination
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
