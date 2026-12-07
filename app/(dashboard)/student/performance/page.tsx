
"use client";

import { useState } from "react";
import {
  GraduationCap,
  FileText,
  Clock,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Search,
  AlertCircle,
  Award,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

type Result = {
  id: number;
  exam_id: number;
  exam_title?: string;
  obtained_marks: number;
  total_marks: number;
  percentage: number;
  teacher_status: string;
  submitted_at: string;
};

type Performance = {
  total_attempts: number;
  approved_count: number;
  pending_review_count: number;
  average_percentage: number;
  highest_marks: number;
  lowest_marks: number;
  results: Result[];
};

export default function StudentPerformancePage() {
  const [studentName, setStudentName] = useState("");
  const [performance, setPerformance] = useState<Performance | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadPerformance() {
    if (!studentName.trim()) {
      setError("Please enter your student name.");
      return;
    }

    setLoading(true);
    setError("");
    setPerformance(null);

    try {
      const response = await apiFetch(
        `http://localhost:8000/api/student/performance?student_name=${encodeURIComponent(studentName.trim())}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load performance.");
      }

      setPerformance(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  const stats = performance
    ? [
        {
          label: "Total Attempts",
          value: performance.total_attempts,
          icon: FileText,
        },
        {
          label: "Approved Results",
          value: performance.approved_count,
          icon: CheckCircle2,
        },
        {
          label: "Pending Review",
          value: performance.pending_review_count,
          icon: Clock,
        },
        {
          label: "Average Percentage",
          value: `${Number(performance.average_percentage || 0).toFixed(1)}%`,
          icon: TrendingUp,
        },
      ]
    : [];

  return (
    <div className="space-y-8 p-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
          <GraduationCap size={28} />
        </div>

        <div>
          <h1 className="text-3xl font-bold">
            Student Performance
          </h1>
          <p className="text-sm text-muted-foreground">
            Track examination results and academic progress.
          </p>
        </div>
      </div>

      <div className="max-w-2xl rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-2 text-xl font-semibold">
          Find Your Performance
        </h2>

        <p className="mb-5 text-sm text-gray-500">
          Enter the same name used when submitting your examinations.
        </p>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") loadPerformance();
            }}
            placeholder="Enter your student name"
            className="h-11 flex-1 rounded-lg border px-4 outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            onClick={loadPerformance}
            disabled={loading}
            className="flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Search size={17} />
            {loading ? "Loading..." : "View Results"}
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={18} />
            {error}
          </div>
        )}
      </div>

      {performance && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="rounded-xl border bg-white p-5 shadow-sm"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm text-gray-500">
                      {stat.label}
                    </p>
                    <Icon className="text-blue-600" size={21} />
                  </div>

                  <p className="text-2xl font-bold">
                    {stat.value}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-green-700">
                <Award size={22} />
                <h3 className="font-semibold">Highest Marks</h3>
              </div>
              <p className="mt-3 text-3xl font-bold">
                {performance.highest_marks ?? 0}
              </p>
            </div>

            <div className="rounded-xl border bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2 text-blue-700">
                <TrendingDown size={22} />
                <h3 className="font-semibold">Lowest Marks</h3>
              </div>
              <p className="mt-3 text-3xl font-bold">
                {performance.lowest_marks ?? 0}
              </p>
            </div>
          </div>

          <div className="rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-xl font-semibold">
              Examination History
            </h2>

            {performance.results?.length ? (
              <div className="space-y-4">
                {performance.results.map((result) => (
                  <div
                    key={result.id}
                    className="rounded-lg border p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-semibold">
                          {result.exam_title || `Examination #${result.exam_id}`}
                        </h3>
                        <p className="mt-1 text-xs text-gray-500">
                          {result.submitted_at
                            ? new Date(result.submitted_at).toLocaleString()
                            : "Date unavailable"}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          result.teacher_status === "approved"
                            ? "bg-green-100 text-green-700"
                            : result.teacher_status === "rejected"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {result.teacher_status.replace("_", " ").toUpperCase()}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm text-gray-600">
                        Marks:{" "}
                        <strong>
                          {result.obtained_marks} / {result.total_marks}
                        </strong>
                      </p>

                      <p className="text-sm font-semibold text-blue-700">
                        {Number(result.percentage || 0).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-lg bg-gray-50 p-5 text-center text-sm text-gray-500">
                No examination results found for this student.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
