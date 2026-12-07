
"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  FileText,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Award,
  Printer,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  AlertTriangle,
  CalendarDays,
  Users,
  BrainCircuit,
  Check,
  X,
  Send,
} from "lucide-react";

interface QualityCheck {
  name: string;
  passed: boolean;
  expected?: number;
  actual?: number;
  expected_question_count?: number;
  detected_marks_count?: number;
}

interface QualityReport {
  success?: boolean;
  quality_score?: number;
  status?: string;
  total_checks?: number;
  passed_checks?: number;
  failed_checks?: number;
  issues?: string[];
  checks?: QualityCheck[];
  statistics?: {
    detected_questions?: number;
    detected_question_marks?: number;
    calculated_total_marks?: number;
  };
}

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
  content: string;
  quality_report: QualityReport | null;
  status: string;
  created_at: string;
  updated_at: string;
}

interface Question {
  number: number;
  content: string;
  marks: number | null;
}

interface Submission {
  id: number;
  exam_id: number;
  student_name: string;
  answers: Record<string, string>;
  obtained_marks: number;
  evaluation: {
    total_marks?: number;
    feedback?: string;
    question_results?: {
      question?: string;
      marks_awarded?: number;
      max_marks?: number;
      feedback?: string;
    }[];
  } | null;
  teacher_status: string;
  submitted_at: string;
}

function splitExamination(content: string) {
  const answerMarkers = [
    "## SECTION B: ANSWER KEY",
    "## ANSWER KEY",
    "## SUGGESTED ANSWERS",
    "SECTION B: ANSWER KEY",
    "ANSWER KEY",
  ];

  let questionText = content;
  let answerText = "";

  for (const marker of answerMarkers) {
    const index = content.toUpperCase().indexOf(marker.toUpperCase());

    if (index !== -1) {
      questionText = content.slice(0, index);
      answerText = content.slice(index);
      break;
    }
  }

  return { questionText, answerText };
}

function parseQuestions(content: string): Question[] {
  const lines = content.split("\n");
  const questions: Question[] = [];
  let currentQuestion: Question | null = null;

  const questionPattern =
    /^\s*(?:\*\*)?(?:Question|Q)\s*(\d+)\s*:?(?:\*\*)?\s*$/i;

  for (const line of lines) {
    const match = line.match(questionPattern);

    if (match) {
      if (currentQuestion) questions.push(currentQuestion);

      currentQuestion = {
        number: Number(match[1]),
        content: "",
        marks: null,
      };

      continue;
    }

    if (!currentQuestion) continue;

    const markMatch = line.match(/\*\*Marks:\*\*\s*(\d+)/i);

    if (markMatch) {
      currentQuestion.marks = Number(markMatch[1]);
      continue;
    }

    if (/^\s*---\s*$/.test(line)) continue;

    currentQuestion.content +=
      (currentQuestion.content ? "\n" : "") + line;
  }

  if (currentQuestion) questions.push(currentQuestion);

  return questions.filter((question) => question.content.trim());
}

function formatDate(value: string) {
  if (!value) return "Not available";

  const date = new Date(value.replace(" ", "T"));

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString();
}

export default function ExaminationDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const examId = params.id;

  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAnswers, setShowAnswers] = useState(false);

  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [submissionLoading, setSubmissionLoading] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [evaluatingId, setEvaluatingId] = useState<number | null>(null);
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [reviewMarks, setReviewMarks] = useState<Record<number, string>>({});
  const [submissionMessage, setSubmissionMessage] = useState("");

  // Load examination
  useEffect(() => {
    if (!examId) return;

    const controller = new AbortController();

    async function fetchExam() {
      try {
        setLoading(true);
        setError("");

        const response = await apiFetch(
          `http://localhost:8000/api/exams/${examId}`,
          { signal: controller.signal }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Could not load examination.");
        }

        setExam(data.exam);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    fetchExam();

    return () => controller.abort();
  }, [examId]);

  // Load student submissions
  async function fetchSubmissions() {
    if (!examId) return;

    setSubmissionLoading(true);
    setSubmissionError("");

    try {
      const response = await apiFetch(
        `http://localhost:8000/api/teacher/exams/${examId}/submissions`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Could not load student submissions."
        );
      }

      setSubmissions(data.submissions || []);
    } catch (err) {
      setSubmissionError(
        err instanceof Error ? err.message : "Unable to load submissions."
      );
    } finally {
      setSubmissionLoading(false);
    }
  }

  useEffect(() => {
    if (examId) fetchSubmissions();
    // Initial load when examination ID changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examId]);

  // Run AI evaluation
  async function evaluateSubmission(attemptId: number) {
    setEvaluatingId(attemptId);
    setSubmissionError("");
    setSubmissionMessage("");

    try {
      const response = await apiFetch(
        `http://localhost:8000/api/teacher/submissions/${attemptId}/evaluate`,
        {
          method: "POST",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "AI evaluation failed.");
      }

      setSubmissionMessage(
        `AI evaluation completed for submission #${attemptId}.`
      );

      await fetchSubmissions();
    } catch (err) {
      setSubmissionError(
        err instanceof Error ? err.message : "AI evaluation failed."
      );
    } finally {
      setEvaluatingId(null);
    }
  }

  // Teacher approval or rejection
  async function reviewSubmission(
    attemptId: number,
    decision: "approved" | "rejected"
  ) {
    setReviewingId(attemptId);
    setSubmissionError("");
    setSubmissionMessage("");

    try {
      const enteredMarks = reviewMarks[attemptId];

      const finalMarks =
        enteredMarks === undefined || enteredMarks.trim() === ""
          ? undefined
          : Number(enteredMarks);

      if (
        finalMarks !== undefined &&
        (!Number.isFinite(finalMarks) ||
          finalMarks < 0 ||
          finalMarks > (exam?.total_marks ?? 0))
      ) {
        throw new Error(
          "Enter valid final marks within the examination's maximum marks."
        );
      }

      const response = await apiFetch(
        `http://localhost:8000/api/teacher/submissions/${attemptId}/review`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            decision,
            ...(decision === "approved" && finalMarks !== undefined
              ? { final_marks: finalMarks }
              : {}),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to review submission.");
      }

      setSubmissionMessage(
        `Submission #${attemptId} ${decision} successfully.`
      );

      await fetchSubmissions();
    } catch (err) {
      setSubmissionError(
        err instanceof Error ? err.message : "Review failed."
      );
    } finally {
      setReviewingId(null);
    }
  }

  const sections = useMemo(
    () => (exam ? splitExamination(exam.content) : null),
    [exam]
  );

  const questions = useMemo(
    () => (sections ? parseQuestions(sections.questionText) : []),
    [sections]
  );

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-muted-foreground">
        <RefreshCw className="h-8 w-8 animate-spin" />
        <p>Loading examination...</p>
      </div>
    );
  }

  if (error || !exam || !sections) {
    return (
      <div className="space-y-5 p-6">
        <button
          onClick={() => router.push("/teacher/examinations")}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Examinations
        </button>

        <div className="rounded-2xl border border-red-500/30 bg-red-500/5 p-8 text-center">
          <AlertCircle className="mx-auto mb-3 h-8 w-8 text-red-500" />
          <h2 className="font-semibold">Unable to load examination</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {error || "Examination not found."}
          </p>
        </div>
      </div>
    );
  }

  const report = exam.quality_report;
  const score = report?.quality_score ?? 0;
  const checks = report?.checks ?? [];
  const issues = report?.issues ?? [];

  const qualityColor =
    score >= 80
      ? "text-emerald-600"
      : score >= 60
        ? "text-amber-600"
        : "text-red-600";

  const statusColor =
    exam.status.toLowerCase() === "published"
      ? "bg-emerald-500/10 text-emerald-600"
      : exam.status.toLowerCase() === "approved"
        ? "bg-blue-500/10 text-blue-600"
        : "bg-amber-500/10 text-amber-600";

  const pendingCount = submissions.filter(
    (item) => item.teacher_status === "pending"
  ).length;

  const reviewCount = submissions.filter(
    (item) => item.teacher_status === "review_required"
  ).length;

  const approvedCount = submissions.filter(
    (item) => item.teacher_status === "approved"
  ).length;

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-4 pb-12 sm:p-6 lg:p-8">
      {/* Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => router.push("/teacher/examinations")}
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Examinations
        </button>

        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
        >
          <Printer className="h-4 w-4" />
          Print Examination
        </button>
      </div>

      {/* Examination Header */}
      <section className="relative overflow-hidden rounded-3xl border bg-card p-6 sm:p-8">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary/5 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-start">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-primary">
              <BookOpen className="h-4 w-4" />
              TEACHER WORKSPACE
            </div>

            <h1 className="max-w-3xl text-2xl font-bold tracking-tight sm:text-3xl">
              {exam.title}
            </h1>

            <p className="text-sm text-muted-foreground">
              {exam.subject} · {exam.topic || "General Topic"}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span
                className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${statusColor}`}
              >
                {exam.status}
              </span>

              <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-medium">
                {exam.difficulty || "Not specified"} Difficulty
              </span>

              <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-medium">
                Examination #{exam.id}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border bg-background/80 p-4 md:min-w-36">
            <p className="text-xs text-muted-foreground">Total Marks</p>
            <p className="mt-1 text-4xl font-bold">{exam.total_marks}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Maximum score
            </p>
          </div>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <InfoCard
          icon={<ClipboardList className="h-5 w-5" />}
          label="Questions"
          value={String(exam.question_count)}
          description="Total questions"
        />

        <InfoCard
          icon={<Award className="h-5 w-5" />}
          label="Full Marks"
          value={String(exam.total_marks)}
          description="Maximum obtainable marks"
        />

        <InfoCard
          icon={<Clock className="h-5 w-5" />}
          label="Duration"
          value={`${exam.duration_minutes} min`}
          description="Examination time"
        />

        <InfoCard
          icon={<FileText className="h-5 w-5" />}
          label="Question Type"
          value={exam.question_type || "Mixed"}
          description="Question format"
        />
      </section>

      {/* Examination Information */}
      <section className="rounded-2xl border bg-card p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-primary" />
          <h2 className="font-semibold">Examination Information</h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Detail label="Subject" value={exam.subject} />
          <Detail label="Topic" value={exam.topic || "Not specified"} />
          <Detail label="Difficulty" value={exam.difficulty || "Not specified"} />
          <Detail label="Created" value={formatDate(exam.created_at)} />
          <Detail label="Last Updated" value={formatDate(exam.updated_at)} />
          <Detail label="Database ID" value={`#${exam.id}`} />
        </div>
      </section>

      {/* Question Paper */}
      <section className="space-y-5" id="question-paper">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-bold">Question Paper</h2>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Review the generated questions before approving the examination.
            </p>
          </div>

          <span className="rounded-full bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
            {questions.length} parsed questions
          </span>
        </div>

        {questions.length > 0 ? (
          <div className="space-y-4">
            {questions.map((question) => (
              <article
                key={question.number}
                className="rounded-2xl border bg-card p-5 transition hover:border-primary/40 sm:p-6"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                      {question.number}
                    </div>

                    <h3 className="font-semibold">
                      Question {question.number}
                    </h3>
                  </div>

                  {question.marks !== null && (
                    <span className="rounded-lg bg-muted px-3 py-1.5 text-xs font-semibold">
                      {question.marks} Marks
                    </span>
                  )}
                </div>

                <div className="whitespace-pre-wrap break-words text-sm leading-7 text-foreground">
                  {question.content.trim()}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border bg-card p-6">
            <p className="mb-3 text-sm text-muted-foreground">
              The question formatter could not recognize this paper's format.
              Showing the original content instead.
            </p>
            <pre className="whitespace-pre-wrap break-words text-sm leading-7">
              {sections.questionText}
            </pre>
          </div>
        )}
      </section>

      {/* Answer Key */}
      {sections.answerText && (
        <section className="overflow-hidden rounded-2xl border bg-card">
          <button
            onClick={() => setShowAnswers(!showAnswers)}
            className="flex w-full items-center justify-between gap-3 p-5 text-left transition hover:bg-muted/50 sm:p-6"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-500/10 p-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
              </div>

              <div>
                <h2 className="font-semibold">
                  Answer Key & Suggested Answers
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Teacher-only review section
                </p>
              </div>
            </div>

            {showAnswers ? (
              <ChevronUp className="h-5 w-5" />
            ) : (
              <ChevronDown className="h-5 w-5" />
            )}
          </button>

          {showAnswers && (
            <div className="border-t bg-muted/20 p-5 sm:p-6">
              <pre className="whitespace-pre-wrap break-words text-sm leading-7">
                {sections.answerText}
              </pre>
            </div>
          )}
        </section>
      )}

      {/* Quality Intelligence */}
      <section className="space-y-5">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-bold">Quality Intelligence</h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Examination validation and quality checks.
          </p>
        </div>

        {report ? (
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="rounded-2xl border bg-card p-6">
              <p className="text-sm font-medium text-muted-foreground">
                Quality Score
              </p>

              <div className="mt-5 flex items-center gap-5">
                <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-[9px] border-muted">
                  <div
                    className="absolute inset-0 rounded-full border-[9px] border-primary"
                    style={{
                      clipPath: `inset(${100 - Math.max(0, Math.min(100, score))}% 0 0 0)`,
                    }}
                  />
                  <span className={`text-3xl font-bold ${qualityColor}`}>
                    {score}
                  </span>
                </div>

                <div>
                  <p className={`text-lg font-bold capitalize ${qualityColor}`}>
                    {report.status || "Not rated"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Based on saved validation checks
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-emerald-500/10 p-3">
                  <p className="text-xl font-bold text-emerald-600">
                    {report.passed_checks ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground">Passed</p>
                </div>

                <div className="rounded-xl bg-red-500/10 p-3">
                  <p className="text-xl font-bold text-red-600">
                    {report.failed_checks ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground">Failed</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border bg-card p-5 lg:col-span-2">
              <h3 className="mb-4 font-semibold">Validation Checklist</h3>

              <div className="space-y-3">
                {checks.map((check, index) => (
                  <div
                    key={`${check.name}-${index}`}
                    className="flex items-start justify-between gap-3 rounded-xl bg-muted/50 p-3"
                  >
                    <div className="flex items-start gap-3">
                      {check.passed ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                      )}

                      <div>
                        <p className="text-sm font-medium">{check.name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {check.passed
                            ? "Validation passed"
                            : "Manual review required"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-semibold ${
                        check.passed ? "text-emerald-600" : "text-amber-600"
                      }`}
                    >
                      {check.passed ? "Passed" : "Failed"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {issues.length > 0 && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 lg:col-span-3">
                <div className="mb-3 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                  <h3 className="font-semibold">Issues Requiring Attention</h3>
                </div>

                <ul className="space-y-2">
                  {issues.map((issue, index) => (
                    <li
                      key={index}
                      className="text-sm leading-6 text-muted-foreground"
                    >
                      • {issue}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">
            No quality report is available for this examination.
          </div>
        )}
      </section>

      {/* Student Submissions and Evaluation */}
      <section className="space-y-5" id="student-submissions">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-bold">Student Submissions</h2>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Review answers, run AI evaluation, and approve final marks.
            </p>
          </div>

          <button
            onClick={fetchSubmissions}
            disabled={submissionLoading}
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${submissionLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <InfoCard
            icon={<Users className="h-5 w-5" />}
            label="Total Submissions"
            value={String(submissions.length)}
            description="Received from students"
          />

          <InfoCard
            icon={<BrainCircuit className="h-5 w-5" />}
            label="Awaiting AI"
            value={String(pendingCount)}
            description="Not yet evaluated"
          />

          <InfoCard
            icon={<ShieldCheck className="h-5 w-5" />}
            label="Awaiting Review"
            value={String(reviewCount)}
            description={`${approvedCount} approved`}
          />
        </div>

        {submissionMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            {submissionMessage}
          </div>
        )}

        {submissionError && (
          <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            {submissionError}
          </div>
        )}

        {submissionLoading && submissions.length === 0 ? (
          <div className="flex items-center justify-center gap-3 rounded-2xl border bg-card p-10 text-sm text-muted-foreground">
            <RefreshCw className="h-5 w-5 animate-spin" />
            Loading student submissions...
          </div>
        ) : submissions.length === 0 ? (
          <div className="rounded-2xl border bg-card p-10 text-center">
            <Users className="mx-auto mb-3 h-9 w-9 text-muted-foreground" />
            <h3 className="font-semibold">No submissions yet</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Student submissions for this examination will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {submissions.map((submission) => {
              const status = submission.teacher_status || "pending";

              const statusStyle =
                status === "approved"
                  ? "bg-emerald-500/10 text-emerald-700"
                  : status === "rejected"
                    ? "bg-red-500/10 text-red-700"
                    : status === "review_required"
                      ? "bg-amber-500/10 text-amber-700"
                      : "bg-blue-500/10 text-blue-700";

              return (
                <article
                  key={submission.id}
                  className="space-y-5 rounded-2xl border bg-card p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold">
                        {submission.student_name}
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Submission #{submission.id} ·{" "}
                        {formatDate(submission.submitted_at)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${statusStyle}`}
                    >
                      {status.replace("_", " ")}
                    </span>
                  </div>

                  {/* Student answers */}
                  <div className="space-y-3">
                    <h4 className="flex items-center gap-2 text-sm font-semibold">
                      <FileText className="h-4 w-4 text-primary" />
                      Student Answers
                    </h4>

                    {Object.entries(submission.answers || {}).map(
                      ([question, answer]) => (
                        <div
                          key={question}
                          className="rounded-xl bg-muted/50 p-4"
                        >
                          <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">
                            {question.replace(/_/g, " ")}
                          </p>
                          <p className="whitespace-pre-wrap break-words text-sm leading-6">
                            {answer}
                          </p>
                        </div>
                      )
                    )}
                  </div>

                  {/* AI evaluation results */}
                  {submission.evaluation && (
                    <div className="space-y-3 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="flex items-center gap-2 font-semibold">
                          <BrainCircuit className="h-5 w-5 text-blue-600" />
                          AI Evaluation
                        </h4>

                        <span className="text-lg font-bold text-blue-700">
                          {submission.obtained_marks} / {exam.total_marks}
                        </span>
                      </div>

                      {submission.evaluation.feedback && (
                        <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                          {submission.evaluation.feedback}
                        </p>
                      )}

                      {submission.evaluation.question_results?.map(
                        (result, index) => (
                          <div
                            key={index}
                            className="rounded-lg bg-background p-3"
                          >
                            <p className="text-sm font-medium">
                              {result.question || `Question ${index + 1}`}
                            </p>
                            <p className="mt-1 text-sm font-semibold text-blue-700">
                              {result.marks_awarded ?? 0} /{" "}
                              {result.max_marks ?? 0} marks
                            </p>
                            {result.feedback && (
                              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                                {result.feedback}
                              </p>
                            )}
                          </div>
                        )
                      )}

                      <p className="text-xs text-amber-700">
                        AI marks are provisional until the teacher approves
                        the result.
                      </p>
                    </div>
                  )}

                  {/* Action buttons */}
                  {status === "pending" && (
                    <button
                      onClick={() => evaluateSubmission(submission.id)}
                      disabled={evaluatingId !== null || reviewingId !== null}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      <BrainCircuit className="h-4 w-4" />
                      {evaluatingId === submission.id
                        ? "Evaluating with AI..."
                        : "Evaluate with AI"}
                    </button>
                  )}

                  {status === "review_required" && (
                    <div className="space-y-4 rounded-xl border border-amber-500/30 p-4">
                      <div>
                        <h4 className="font-semibold">
                          Teacher Final Review
                        </h4>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Review the AI suggestion and enter adjusted final
                          marks if necessary.
                        </p>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium">
                          Final Marks (optional)
                        </label>

                        <input
                          type="number"
                          min="0"
                          max={exam.total_marks}
                          step="0.5"
                          value={reviewMarks[submission.id] ?? ""}
                          onChange={(e) =>
                            setReviewMarks((previous) => ({
                              ...previous,
                              [submission.id]: e.target.value,
                            }))
                          }
                          placeholder={`AI suggested: ${submission.obtained_marks}`}
                          className="h-11 w-full rounded-lg border bg-background px-4 outline-none focus:ring-2 focus:ring-primary"
                        />
                        <p className="mt-1 text-xs text-muted-foreground">
                          Leave empty to use the AI suggested marks.
                        </p>
                      </div>

                      <div className="flex flex-col gap-3 sm:flex-row">
                        <button
                          onClick={() =>
                            reviewSubmission(submission.id, "approved")
                          }
                          disabled={reviewingId !== null}
                          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <Check className="h-4 w-4" />
                          {reviewingId === submission.id
                            ? "Processing..."
                            : "Approve Result"}
                        </button>

                        <button
                          onClick={() =>
                            reviewSubmission(submission.id, "rejected")
                          }
                          disabled={reviewingId !== null}
                          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-red-500/30 px-4 text-sm font-semibold text-red-600 hover:bg-red-500/10 disabled:opacity-50"
                        >
                          <X className="h-4 w-4" />
                          Reject Result
                        </button>
                      </div>
                    </div>
                  )}

                  {status === "approved" && (
                    <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-sm font-medium text-emerald-700">
                      <CheckCircle2 className="h-5 w-5" />
                      Final result approved: {submission.obtained_marks} /{" "}
                      {exam.total_marks}
                    </div>
                  )}

                  {status === "rejected" && (
                    <div className="flex items-center gap-2 rounded-xl bg-red-500/10 p-3 text-sm font-medium text-red-700">
                      <AlertCircle className="h-5 w-5" />
                      This submission has been rejected.
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Original Content */}
      <details className="rounded-2xl border bg-card p-5">
        <summary className="cursor-pointer text-sm font-semibold">
          View Complete Original AI-Generated Content
        </summary>

        <pre className="mt-5 whitespace-pre-wrap break-words rounded-xl bg-muted p-4 text-xs leading-6">
          {exam.content}
        </pre>
      </details>

      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }

          aside,
          header,
          button,
          summary,
          .no-print {
            display: none !important;
          }

          main {
            padding: 0 !important;
            margin: 0 !important;
          }

          #question-paper {
            display: block !important;
          }

          article {
            break-inside: avoid;
            border: 1px solid #ddd !important;
          }

          * {
            color: black !important;
            box-shadow: none !important;
          }
        }
      `}</style>
    </div>
  );
}

function InfoCard({
  icon,
  label,
  value,
  description,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border bg-card p-5 transition hover:border-primary/40">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span className="text-sm">{label}</span>
      </div>

      <p className="mt-3 text-2xl font-bold">{value}</p>

      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-sm font-medium">{value}</p>
    </div>
  );
}
