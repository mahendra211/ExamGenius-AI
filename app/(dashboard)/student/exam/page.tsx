
"use client";

import { useState } from "react";
import {
  Clock,
  FileText,
  GraduationCap,
  Play,
  CheckCircle2,
  AlertCircle,
  Send,
  User,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

type Question = {
  number: number;
  text: string;
  marks: number | null;
};

type Exam = {
  id: number;
  title: string;
  subject: string;
  topic: string;
  total_marks: number;
  question_count: number;
  duration_minutes: number;
  content: string;
};

function extractQuestions(content: string): Question[] {
  const lines = content.split("\n");
  const questions: Question[] = [];
  let current: Question | null = null;

  const header =
    /^\s*(?:\*\*)?(?:Question|Q)\s*(\d+)\s*:?(?:\*\*)?\s*(.*)$/i;

  for (const line of lines) {
    const match = line.match(header);

    if (match) {
      if (current) questions.push(current);

      current = {
        number: Number(match[1]),
        text: match[2].trim(),
        marks: null,
      };
    } else if (current) {
      const marksMatch = line.match(/\*\*Marks:\*\*\s*(\d+)/i);

      if (marksMatch) {
        current.marks = Number(marksMatch[1]);
      }

      current.text += (current.text ? "\n" : "") + line;
    }
  }

  if (current) questions.push(current);

  return questions.filter((question) => question.text.trim());
}

export default function StudentExamPage() {
  const [examId, setExamId] = useState("");
  const [exam, setExam] = useState<Exam | null>(null);
  const [studentName, setStudentName] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const questions = exam ? extractQuestions(exam.content) : [];

  async function loadExam() {
    if (!/^[1-9]\d*$/.test(examId.trim())) {
      setError("Please enter a valid examination ID.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");
    setExam(null);
    setAnswers({});

    try {
      const response = await apiFetch(
        `http://localhost:8000/api/student/exams/${examId.trim()}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load examination.");
      }

      setExam(data.exam);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  async function submitExam() {
    if (!exam) return;

    if (!studentName.trim()) {
      setError("Please enter your name.");
      return;
    }

    const answeredQuestions = Object.entries(answers).filter(
      ([, answer]) => answer.trim()
    );

    if (answeredQuestions.length === 0) {
      setError("Please answer at least one question.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiFetch(
        `http://localhost:8000/api/student/exams/${exam.id}/submit`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            student_name: studentName.trim(),
            answers,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to submit examination.");
      }

      setSuccess(
        data.message || "Your examination has been submitted successfully."
      );

      setAnswers({});
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Submission failed."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8 p-6">
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-blue-100 p-3 text-blue-700">
          <GraduationCap size={28} />
        </div>

        <div>
          <h1 className="text-3xl font-bold">Online Examination</h1>
          <p className="text-sm text-muted-foreground">
            Access and submit examinations published by your teacher.
          </p>
        </div>
      </div>

      <div className="max-w-2xl rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-2 text-xl font-semibold">
          Find Your Examination
        </h2>

        <p className="mb-5 text-sm text-gray-500">
          Enter your examination ID.
        </p>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="number"
            min="1"
            value={examId}
            onChange={(e) => setExamId(e.target.value)}
            placeholder="Examination ID"
            className="h-11 flex-1 rounded-lg border px-4 outline-none focus:ring-2 focus:ring-blue-500"
          />

          <button
            onClick={loadExam}
            disabled={loading}
            className="flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Play size={17} />
            {loading ? "Loading..." : "Find Exam"}
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={18} />
            {error}
          </div>
        )}
      </div>

      {exam && (
        <div className="max-w-4xl space-y-5 rounded-xl border bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-green-700">
            <CheckCircle2 size={20} />
            <span className="font-medium">
              Published examination found
            </span>
          </div>

          <div>
            <h2 className="text-2xl font-bold">{exam.title}</h2>
            <p className="mt-1 text-sm text-gray-500">
              {exam.subject} · {exam.topic}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg bg-gray-50 p-4">
              <FileText className="mb-2 text-blue-600" />
              <p className="text-xl font-bold">{exam.question_count}</p>
              <p className="text-sm text-gray-500">Questions</p>
            </div>

            <div className="rounded-lg bg-gray-50 p-4">
              <GraduationCap className="mb-2 text-blue-600" />
              <p className="text-xl font-bold">{exam.total_marks}</p>
              <p className="text-sm text-gray-500">Marks</p>
            </div>

            <div className="rounded-lg bg-gray-50 p-4">
              <Clock className="mb-2 text-blue-600" />
              <p className="text-xl font-bold">
                {exam.duration_minutes}
              </p>
              <p className="text-sm text-gray-500">Minutes</p>
            </div>
          </div>

          <div className="space-y-4 rounded-lg border p-5">
            <h3 className="text-lg font-semibold">
              Examination Questions
            </h3>

            {questions.length > 0 ? (
              questions.map((question) => (
                <div
                  key={question.number}
                  className="space-y-3 rounded-lg border p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-semibold">
                      Question {question.number}
                    </h4>

                    {question.marks !== null && (
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                        {question.marks} marks
                      </span>
                    )}
                  </div>

                  <p className="whitespace-pre-wrap text-sm leading-7 text-gray-700">
                    {question.text}
                  </p>

                  <textarea
                    value={answers[String(question.number)] || ""}
                    onChange={(e) =>
                      setAnswers((previous) => ({
                        ...previous,
                        [String(question.number)]: e.target.value,
                      }))
                    }
                    placeholder={`Write your answer for Question ${question.number}...`}
                    rows={4}
                    className="w-full rounded-lg border p-4 text-sm leading-7 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              ))
            ) : (
              <>
                <p className="text-sm text-gray-500">
                  Questions could not be separated automatically. Use the
                  complete examination paper below and enter your answers
                  in the response field.
                </p>

                <pre className="whitespace-pre-wrap font-sans text-sm leading-7 text-gray-700">
                  {exam.content}
                </pre>

                <textarea
                  value={answers.written_response || ""}
                  onChange={(e) =>
                    setAnswers({
                      written_response: e.target.value,
                    })
                  }
                  placeholder="Write your answers here..."
                  rows={10}
                  className="w-full rounded-lg border p-4 text-sm leading-7 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </>
            )}
          </div>

          <div className="space-y-4 rounded-lg border p-5">
            <h3 className="text-lg font-semibold">
              Submit Your Examination
            </h3>

            <div>
              <label className="mb-2 flex items-center gap-2 text-sm font-medium">
                <User size={17} />
                Student Name
              </label>

              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Enter your full name"
                className="h-11 w-full rounded-lg border px-4 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              onClick={submitExam}
              disabled={submitting || !!success}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-green-600 px-6 font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              <Send size={17} />
              {submitting ? "Submitting..." : "Submit Examination"}
            </button>

            {success && (
              <div className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                <CheckCircle2 size={18} />
                {success}
              </div>
            )}

            {error && (
              <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={18} />
                {error}
              </div>
            )}
          </div>

          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            Submitted answers are stored for evaluation. AI-generated marks
            are provisional and require teacher review.
          </p>
        </div>
      )}
    </div>
  );
}
