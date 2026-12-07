
"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  Plus,
  Search,
  BookOpen,
  Trash2,
  Pencil,
  X,
  Loader2,
  RefreshCw,
  Save,
  AlertCircle,
} from "lucide-react";

interface Question {
  id: number;
  question_text: string;
  subject: string;
  topic: string | null;
  question_type: string;
  difficulty: string;
  marks: number;
  answer: string | null;
  explanation: string | null;
  status: string;
  created_at: string;
}

const API = "http://localhost:8000/api/questions";

const emptyForm = {
  question_text: "",
  subject: "",
  topic: "",
  question_type: "Short Answer",
  difficulty: "Medium",
  marks: 5,
  answer: "",
  explanation: "",
};

export default function QuestionBankPage() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);

  async function loadQuestions() {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());

      const response = await apiFetch(`${API}?${params.toString()}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not load questions.");
      }

      setQuestions(
        Array.isArray(data) ? data : data.questions || data.items || []
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not connect to backend."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQuestions();
  }, [search]);

  function openAddForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  }

  function openEditForm(question: Question) {
    setForm({
      question_text: question.question_text,
      subject: question.subject,
      topic: question.topic || "",
      question_type: question.question_type,
      difficulty: question.difficulty,
      marks: question.marks,
      answer: question.answer || "",
      explanation: question.explanation || "",
    });
    setEditingId(question.id);
    setShowForm(true);
  }

  async function saveQuestion(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const response = await apiFetch(
        editingId ? `${API}/${editingId}` : API,
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            marks: Number(form.marks),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not save question.");
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadQuestions();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save question."
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteQuestion(id: number) {
    if (!window.confirm("Are you sure you want to delete this question?")) {
      return;
    }

    setError("");

    try {
      const response = await apiFetch(`${API}/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Could not delete question.");
      }

      await loadQuestions();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete question."
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Question Bank
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, manage and organize your examination questions.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          <Plus size={18} />
          Add Question
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="flex items-center gap-3 rounded-lg border bg-background px-3 py-2">
        <Search size={18} className="text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search questions..."
          className="w-full bg-transparent text-sm outline-none"
        />
        <button
          onClick={loadQuestions}
          className="rounded-md p-2 hover:bg-muted"
          title="Refresh"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-semibold">All Questions</h2>
          <p className="text-sm text-muted-foreground">
            {questions.length} questions found
          </p>
        </div>
        <BookOpen size={22} className="text-muted-foreground" />
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="animate-spin" size={20} />
          Loading questions...
        </div>
      ) : questions.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center">
          <BookOpen
            size={40}
            className="mx-auto mb-3 text-muted-foreground"
          />
          <h3 className="font-semibold">No questions found</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Add your first question to build your Question Bank.
          </p>
          <button
            onClick={openAddForm}
            className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground"
          >
            Add Your First Question
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((question) => (
            <div
              key={question.id}
              className="rounded-xl border bg-card p-4 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{question.question_text}</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-muted px-3 py-1">
                      {question.subject}
                    </span>
                    {question.topic && (
                      <span className="rounded-full bg-muted px-3 py-1">
                        {question.topic}
                      </span>
                    )}
                    <span className="rounded-full bg-muted px-3 py-1">
                      {question.question_type}
                    </span>
                    <span className="rounded-full bg-muted px-3 py-1">
                      {question.difficulty}
                    </span>
                    <span className="rounded-full bg-muted px-3 py-1">
                      {question.marks} marks
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-start gap-2">
                  <button
                    onClick={() => openEditForm(question)}
                    className="rounded-lg border p-2 hover:bg-muted"
                    title="Edit question"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => deleteQuestion(question.id)}
                    className="rounded-lg border p-2 text-red-600 hover:bg-red-50"
                    title="Delete question"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <form
            onSubmit={saveQuestion}
            className="my-auto w-full max-w-2xl space-y-4 rounded-xl border bg-background p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">
                {editingId ? "Edit Question" : "Add New Question"}
              </h2>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 hover:bg-muted"
              >
                <X size={20} />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Question *
              </label>
              <textarea
                required
                rows={4}
                value={form.question_text}
                onChange={(e) =>
                  setForm({ ...form, question_text: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-3 text-sm outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter your question..."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Subject *
                </label>
                <input
                  required
                  value={form.subject}
                  onChange={(e) =>
                    setForm({ ...form, subject: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background p-3 text-sm outline-none"
                  placeholder="e.g. Database Management Systems"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Topic
                </label>
                <input
                  value={form.topic}
                  onChange={(e) =>
                    setForm({ ...form, topic: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background p-3 text-sm outline-none"
                  placeholder="e.g. SQL"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Question Type
                </label>
                <select
                  value={form.question_type}
                  onChange={(e) =>
                    setForm({ ...form, question_type: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background p-3 text-sm"
                >
                  <option>MCQ</option>
                  <option>Very Short Answer</option>
                  <option>Short Answer</option>
                  <option>Long Answer</option>
                  <option>Numerical</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Difficulty
                </label>
                <select
                  value={form.difficulty}
                  onChange={(e) =>
                    setForm({ ...form, difficulty: e.target.value })
                  }
                  className="w-full rounded-lg border bg-background p-3 text-sm"
                >
                  <option>Easy</option>
                  <option>Medium</option>
                  <option>Hard</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Marks *
                </label>
                <input
                  required
                  type="number"
                  min="1"
                  value={form.marks}
                  onChange={(e) =>
                    setForm({ ...form, marks: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border bg-background p-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Answer
              </label>
              <textarea
                rows={3}
                value={form.answer}
                onChange={(e) =>
                  setForm({ ...form, answer: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-3 text-sm"
                placeholder="Enter the correct answer..."
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Explanation
              </label>
              <textarea
                rows={2}
                value={form.explanation}
                onChange={(e) =>
                  setForm({ ...form, explanation: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-3 text-sm"
                placeholder="Optional explanation..."
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm text-primary-foreground disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Save size={16} />
                )}
                {editingId ? "Update Question" : "Save Question"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
