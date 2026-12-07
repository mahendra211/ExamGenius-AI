
"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  Users,
  ClipboardList,
  TrendingUp,
  Loader2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

interface PerformanceData {
  total_attempts: number;
  approved_attempts: number;
  pending_reviews: number;
  average_percentage: number;
  highest_marks: number;
  lowest_marks: number;
  results: {
    exam_title: string;
    obtained_marks: number;
    total_marks: number;
    percentage: number;
    submitted_at: string;
  }[];
}

export default function AnalyticsPage() {
  const [data, setData] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const response = await apiFetch(
          "http://localhost:8000/api/student/performance?student_name=Student"
        );

        if (!response.ok) {
          throw new Error("Unable to load analytics.");
        }

        const result = await response.json();
        setData(result);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not connect to the analytics service."
        );
      } finally {
        setLoading(false);
      }
    }

    loadAnalytics();
  }, []);

  const stats = [
    {
      title: "Total Attempts",
      value: data?.total_attempts ?? 0,
      icon: ClipboardList,
    },
    {
      title: "Approved Attempts",
      value: data?.approved_attempts ?? 0,
      icon: Users,
    },
    {
      title: "Pending Reviews",
      value: data?.pending_reviews ?? 0,
      icon: BarChart3,
    },
    {
      title: "Average Percentage",
      value: `${data?.average_percentage ?? 0}%`,
      icon: TrendingUp,
    },
  ];

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Analytics Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Monitor examination performance and student results.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading analytics...
        </div>
      ) : error ? (
        <div className="rounded-lg border border-red-300 p-4 text-sm text-red-600">
          {error}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div key={stat.title} className="rounded-xl border p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">
                      {stat.title}
                    </p>
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <p className="mt-3 text-2xl font-bold">{stat.value}</p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border p-5">
              <h2 className="font-semibold">Highest Marks</h2>
              <p className="mt-3 text-3xl font-bold">
                {data?.highest_marks ?? 0}
              </p>
            </div>

            <div className="rounded-xl border p-5">
              <h2 className="font-semibold">Lowest Marks</h2>
              <p className="mt-3 text-3xl font-bold">
                {data?.lowest_marks ?? 0}
              </p>
            </div>
          </div>

          <div className="rounded-xl border p-5">
            <h2 className="mb-4 font-semibold">
              Recent Examination Results
            </h2>

            {!data?.results?.length ? (
              <p className="text-sm text-muted-foreground">
                No approved examination results available yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="p-3">Examination</th>
                      <th className="p-3">Marks</th>
                      <th className="p-3">Percentage</th>
                      <th className="p-3">Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.results.map((result, index) => (
                      <tr key={index} className="border-b last:border-0">
                        <td className="p-3">{result.exam_title}</td>
                        <td className="p-3">
                          {result.obtained_marks}/{result.total_marks}
                        </td>
                        <td className="p-3">{result.percentage}%</td>
                        <td className="p-3">
                          {result.submitted_at
                            ? new Date(result.submitted_at).toLocaleDateString()
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
