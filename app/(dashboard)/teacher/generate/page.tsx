
"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  Sparkles,
  BrainCircuit,
  FileQuestion,
  Loader2,
  Copy,
  Check,
  RefreshCw,
  WandSparkles,
  ClipboardList,
  GraduationCap,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  SearchCheck,
  BarChart3,
  Save,
  Database,
  BookOpen,
} from "lucide-react";

type QualityCheck = {
  name?: string;
  label?: string;
  passed?: boolean;
  status?: string;
  message?: string;
  details?: string;
};

type QualityReport = {
  success?: boolean;
  score?: number;
  quality_score?: number;
  status?: string;
  total_checks?: number;
  passed_checks?: number;
  failed_checks?: number;
  checks?: QualityCheck[] | Record<string, unknown>;
  issues?: string[];
  duplicates?: unknown[];
  statistics?: Record<string, unknown>;
};

type ParsedQuestion = {
  question_text: string;
  marks: number;
  answer: string;
  explanation: string;
};

export default function GenerateExamPage() {
  const [subject, setSubject] = useState("Database Management Systems");
  const [topic, setTopic] = useState("");
  const [questionType, setQuestionType] = useState("Mixed");
  const [difficulty, setDifficulty] = useState("Medium");
  const [totalMarks, setTotalMarks] = useState("50");
  const [questionCount, setQuestionCount] = useState("10");
  const [duration, setDuration] = useState("60");
  const [additionalInstructions, setAdditionalInstructions] = useState("");

  const [generatedContent, setGeneratedContent] = useState("");
  const [qualityReport, setQualityReport] = useState<QualityReport | null>(null);

  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [saving, setSaving] = useState(false);

  const [savingQuestions, setSavingQuestions] = useState(false);
  const [bankSaveSuccess, setBankSaveSuccess] = useState("");
  const [bankSaveError, setBankSaveError] = useState("");
  const [bankSavedCount, setBankSavedCount] = useState(0);

  const [error, setError] = useState("");
  const [validationError, setValidationError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");

  const [savedExamId, setSavedExamId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  // --------------------------------------------------
  // EXTRACT QUESTIONS AND ANSWERS FROM GENERATED EXAM
  // --------------------------------------------------

  const parseGeneratedQuestions = (content: string): ParsedQuestion[] => {
    const questionSectionMatch = content.match(
      /SECTION A:\s*QUESTIONS([\s\S]*?)(?=SECTION B:\s*ANSWER KEY|$)/i
    );

    const answerSectionMatch = content.match(
      /SECTION B:\s*ANSWER KEY([\s\S]*?)(?=SECTION C:\s*EXAMINATION SUMMARY|$)/i
    );

    if (!questionSectionMatch) {
      throw new Error(
        "Could not find SECTION A: QUESTIONS. Please generate the examination using the expected format."
      );
    }

    const questionSection = questionSectionMatch[1];
    const answerSection = answerSectionMatch?.[1] || "";

    const questionBlocks = [
      ...questionSection.matchAll(
        /###\s*Question\s*(\d+)\s*:?([\s\S]*?)(?=###\s*Question\s*\d+|$)/gi
      ),
    ];

    const answerBlocks = [
      ...answerSection.matchAll(
        /###\s*Question\s*(\d+)\s*:?([\s\S]*?)(?=###\s*Question\s*\d+|$)/gi
      ),
    ];

    const answerMap = new Map<
      number,
      { answer: string; explanation: string }
    >();

    for (const match of answerBlocks) {
      const questionNumber = Number(match[1]);
      const block = match[2];

      const answerMatch = block.match(
        /\*\*Answer:\*\*\s*([\s\S]*?)(?=\*\*Answer Points:\*\*|$)/i
      );

      const pointsMatch = block.match(
        /\*\*Answer Points:\*\*\s*([\s\S]*?)$/i
      );

      answerMap.set(questionNumber, {
        answer: answerMatch?.[1]?.trim() || "",
        explanation: pointsMatch?.[1]?.trim() || "",
      });
    }

    const parsedQuestions: ParsedQuestion[] = [];

    for (const match of questionBlocks) {
      const questionNumber = Number(match[1]);
      const block = match[2];

      const marksMatch = block.match(
        /(?:Marks|Mark)\s*:\s*(\d+)/i
      );

      const questionMatch = block.match(
        /\*\*Question:\*\*\s*([\s\S]*?)(?=\n\s*(?:\*\*|(?:Marks|Mark)\s*:)|$)/i
      );

      const marks = Number(marksMatch?.[1] || 0);
      const questionText = questionMatch?.[1]?.trim() || "";

      if (!questionText || !Number.isInteger(marks) || marks < 1) {
        continue;
      }

      const answerDetails = answerMap.get(questionNumber);

      parsedQuestions.push({
        question_text: questionText,
        marks,
        answer: answerDetails?.answer || "",
        explanation: answerDetails?.explanation || "",
      });
    }

    if (parsedQuestions.length === 0) {
      throw new Error(
        "No questions could be extracted. Make sure the generated paper follows the required question format."
      );
    }

    return parsedQuestions;
  };

  // --------------------------------------------------
  // EXAMINATION QUALITY VALIDATION
  // --------------------------------------------------

  const validateExam = async (content: string) => {
    if (!content.trim()) {
      setValidationError("There is no examination content to validate.");
      return;
    }

    setValidating(true);
    setValidationError("");
    setQualityReport(null);

    try {
      const response = await apiFetch(
        "http://localhost:8000/api/ai/validate-exam",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            content,
            expected_question_count: Number(questionCount),
            expected_total_marks: Number(totalMarks),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Examination validation failed."
        );
      }

      const report = data.validation ?? data;

      if (
        typeof report !== "object" ||
        report === null ||
        (
          !Array.isArray(report.checks) &&
          typeof report.checks !== "object"
        )
      ) {
        throw new Error(
          "The server returned an unexpected validation report."
        );
      }

      setQualityReport(report as QualityReport);
    } catch (err) {
      setValidationError(
        err instanceof Error
          ? err.message
          : "Could not validate the examination."
      );
    } finally {
      setValidating(false);
    }
  };

  // --------------------------------------------------
  // GENERATE EXAMINATION
  // --------------------------------------------------

  const generateExam = async () => {
    if (!subject.trim() || !topic.trim()) {
      setError("Please enter both subject and topic.");
      return;
    }

    const marks = Number(totalMarks);
    const count = Number(questionCount);
    const minutes = Number(duration);

    if (
      !Number.isInteger(marks) ||
      !Number.isInteger(count) ||
      !Number.isInteger(minutes) ||
      marks < 1 ||
      count < 1 ||
      minutes < 1
    ) {
      setError("Please enter valid positive whole numbers.");
      return;
    }

    if (count > marks) {
      setError("Question count cannot exceed total marks.");
      return;
    }

    setLoading(true);
    setError("");
    setValidationError("");
    setSaveError("");
    setSaveSuccess("");
    setBankSaveSuccess("");
    setBankSaveError("");
    setBankSavedCount(0);
    setSavedExamId(null);
    setGeneratedContent("");
    setQualityReport(null);

    const prompt = `
You are an expert university examination paper setter.

Create a complete examination paper using these settings:

Subject: ${subject}
Topics: ${topic}
Question Type: ${questionType}
Difficulty: ${difficulty}
Total Marks: ${marks}
Number of Questions: ${count}
Duration: ${minutes} minutes

Additional Instructions:
${additionalInstructions || "None"}

STRICT REQUIREMENTS:

1. Generate exactly ${count} questions.
2. Total marks must equal exactly ${marks}.
3. Every question must have a positive whole-number mark allocation.
4. Use continuous numbering: Question 1, Question 2, etc.
5. Cover the supplied topics appropriately.
6. Avoid repeated questions and repeated learning objectives.
7. Use different concepts and applications.
8. Match the requested difficulty.
9. Include a complete answer key for every question.
10. Keep questions academically accurate.
11. Do not invent textbook references or page numbers.
12. Ensure the sum of question marks equals ${marks}.

QUESTION TYPE:

- MCQ: Four options and one correct answer.
- Very Short: Focused questions with concise answers.
- Short: Questions requiring explanations and key points.
- Long: Detailed analytical questions.
- Numerical: Solvable problems with working.
- Mixed: A suitable variety.

DIFFICULTY:

- Easy: Definitions and basic understanding.
- Medium: Comparisons, explanations and applications.
- Hard: Analysis and advanced problem-solving.

OUTPUT FORMAT:

# Examination Question Paper

Subject: ${subject}
Topics: ${topic}
Duration: ${minutes} minutes
Full Marks: ${marks}
Difficulty: ${difficulty}

## SECTION A: QUESTIONS

### Question 1:
Marks: [number]
**Question:** [question text]

Continue until Question ${count}.

## SECTION B: ANSWER KEY

### Question 1:
**Answer:** [suggested answer]
**Answer Points:** [important points and marking guidance]

Provide an answer for every question.

## SECTION C: EXAMINATION SUMMARY

Include total questions, total marks, duration, difficulty,
question type and topics covered.

FINAL CHECK:
- Exactly ${count} questions.
- Continuous numbering.
- Every question has marks.
- Total marks equal ${marks}.
- Every question has an answer.
- No substantially repeated questions.
- All supplied topics are covered.

Return ONLY the completed examination paper.
Do not include internal planning.
`;

    try {
      const response = await apiFetch(
        "http://localhost:8000/api/ai/generate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ prompt }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "AI examination generation failed."
        );
      }

      const content = data.content ?? data.response;

      if (typeof content !== "string" || !content.trim()) {
        throw new Error(
          "The AI returned an empty response. Please try again."
        );
      }

      setGeneratedContent(content);

      await validateExam(content);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // SAVE EXAMINATION
  // --------------------------------------------------

  const saveExam = async () => {
    if (!generatedContent.trim()) {
      setSaveError("Generate an examination before saving.");
      return;
    }

    if (savedExamId !== null) {
      setSaveError("This examination has already been saved.");
      return;
    }

    setSaving(true);
    setSaveError("");
    setSaveSuccess("");

    try {
      const response = await apiFetch(
        "http://localhost:8000/api/exams",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: `${subject} - ${topic}`,
            subject,
            topic,
            question_type: questionType,
            difficulty,
            total_marks: Number(totalMarks),
            question_count: Number(questionCount),
            duration_minutes: Number(duration),
            content: generatedContent,
            quality_report: qualityReport,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Could not save examination."
        );
      }

      if (!data.exam?.id) {
        throw new Error(
          "The server did not return the saved examination ID."
        );
      }

      setSavedExamId(data.exam.id);
      setSaveSuccess(
        `Examination saved successfully! Exam ID: ${data.exam.id}`
      );
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving."
      );
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // SAVE GENERATED QUESTIONS TO QUESTION BANK
  // --------------------------------------------------

  const saveGeneratedQuestions = async () => {
    if (!generatedContent.trim()) {
      setBankSaveError("Generate an examination first.");
      return;
    }

    if (bankSavedCount > 0) {
      setBankSaveError(
        "Questions from this examination have already been saved."
      );
      return;
    }

    setSavingQuestions(true);
    setBankSaveError("");
    setBankSaveSuccess("");

    let savedCount = 0;

    try {
      const parsedQuestions = parseGeneratedQuestions(generatedContent);

      for (const question of parsedQuestions) {
        const response = await apiFetch(
          "http://localhost:8000/api/questions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              question_text: question.question_text,
              subject,
              topic,
              question_type: questionType,
              difficulty,
              marks: question.marks,
              answer: question.answer,
              explanation: question.explanation,
            }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.detail ||
            `Could not save question ${savedCount + 1}.`
          );
        }

        savedCount++;
        setBankSavedCount(savedCount);
      }

      setBankSaveSuccess(
        `Successfully saved ${savedCount} question(s) to your Question Bank.`
      );
    } catch (err) {
      if (savedCount > 0) {
        setBankSaveError(
          `${savedCount} question(s) were saved, but the remaining questions could not be saved. ${
            err instanceof Error ? err.message : ""
          }`
        );
      } else {
        setBankSaveError(
          err instanceof Error
            ? err.message
            : "Could not save questions to the Question Bank."
        );
      }
    } finally {
      setSavingQuestions(false);
    }
  };

  // --------------------------------------------------
  // COPY EXAMINATION
  // --------------------------------------------------

  const copyContent = async () => {
    if (!generatedContent) return;

    try {
      await navigator.clipboard.writeText(generatedContent);
      setCopied(true);

      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy the generated examination.");
    }
  };

  // --------------------------------------------------
  // QUALITY REPORT HELPERS
  // --------------------------------------------------

  const score =
    qualityReport?.score ??
    qualityReport?.quality_score ??
    null;

  const checks: QualityCheck[] = !qualityReport?.checks
    ? []
    : Array.isArray(qualityReport.checks)
      ? qualityReport.checks
      : Object.entries(qualityReport.checks).map(
          ([name, value]) => ({
            name,
            passed: Boolean(value),
          })
        );

  // --------------------------------------------------
  // PAGE UI
  // --------------------------------------------------

  return (
    <main className="min-h-screen space-y-8 pb-12">

      {/* PAGE HEADER */}

      <section className="relative overflow-hidden rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-950 via-indigo-900 to-violet-900 p-7 text-white shadow-xl sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-violet-400/20 blur-3xl" />

        <div className="relative z-10 max-w-3xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm text-indigo-100">
            <Sparkles size={16} />
            Powered by Local AI · Qwen 2.5 3B
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            AI Examination Generator
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-7 text-indigo-100 sm:text-base">
            Create structured examination papers with AI.
            Generate questions, validate quality and review
            suggested answers before teacher approval.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm">
              <BrainCircuit size={18} />
              Local AI generation
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm">
              <ClipboardList size={18} />
              Custom exam settings
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm">
              <ShieldCheck size={18} />
              Quality validation
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-5 right-8 hidden opacity-20 lg:block">
          <GraduationCap size={150} />
        </div>
      </section>

      {/* CONFIGURATION */}

      <section className="grid grid-cols-1 gap-7 xl:grid-cols-[0.9fr_1.1fr]">

        {/* SETTINGS */}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <WandSparkles size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Examination Settings
              </h2>
              <p className="text-sm text-slate-500">
                Configure your question paper
              </p>
            </div>
          </div>

          <div className="space-y-5">

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Subject
              </label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Enter subject name"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Topics / Chapters
              </label>
              <textarea
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Example: Normalization, SQL, ER Diagram, Transactions"
                rows={3}
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Question Type
              </label>
              <select
                value={questionType}
                onChange={(e) => setQuestionType(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-indigo-500"
              >
                <option value="Mixed">Mixed Questions</option>
                <option value="MCQ">Multiple Choice Questions</option>
                <option value="Very Short">Very Short Answer</option>
                <option value="Short">Short Answer</option>
                <option value="Long">Long Answer</option>
                <option value="Numerical">Numerical Questions</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Difficulty Level
              </label>
              <div className="grid grid-cols-3 gap-2">
                {["Easy", "Medium", "Hard"].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficulty(level)}
                    className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                      difficulty === level
                        ? "border-indigo-600 bg-indigo-600 text-white shadow-md"
                        : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300"
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Total Marks
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Questions
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={questionCount}
                  onChange={(e) => setQuestionCount(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Duration (minutes)
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Additional Instructions
                <span className="ml-2 font-normal text-slate-400">
                  (Optional)
                </span>
              </label>
              <textarea
                value={additionalInstructions}
                onChange={(e) =>
                  setAdditionalInstructions(e.target.value)
                }
                placeholder="Add any special examination requirements..."
                rows={3}
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-indigo-500"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={generateExam}
              disabled={loading || validating || saving}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-indigo-600 px-5 py-4 font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Generating Examination...
                </>
              ) : (
                <>
                  <Sparkles size={20} />
                  Generate Examination
                </>
              )}
            </button>

            <p className="text-center text-xs text-slate-400">
              Generated questions require teacher review before use.
            </p>
          </div>
        </div>

        {/* GENERATED OUTPUT */}

        <div className="flex min-h-[650px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
                <FileQuestion size={22} />
              </div>
              <div>
                <h2 className="font-bold text-slate-900">
                  Generated Examination
                </h2>
                <p className="text-xs text-slate-500">
                  AI-generated preview
                </p>
              </div>
            </div>

            {generatedContent && (
              <button
                type="button"
                onClick={copyContent}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                {copied ? (
                  <>
                    <Check size={16} />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy size={16} />
                    Copy
                  </>
                )}
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {!generatedContent && !loading && (
              <div className="flex h-full min-h-[480px] flex-col items-center justify-center text-center">
                <div className="mb-5 rounded-3xl bg-gradient-to-br from-indigo-50 to-violet-100 p-7 text-indigo-600">
                  <BrainCircuit size={55} />
                </div>
                <h3 className="text-lg font-bold text-slate-800">
                  Your examination starts here
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  Configure your examination settings and let
                  ExamGenius AI generate a question paper with
                  suggested answers.
                </p>
                <div className="mt-7 flex flex-wrap justify-center gap-2">
                  {["Question Paper", "Answer Key", "Quality Report"].map(
                    (item) => (
                      <span
                        key={item}
                        className="rounded-full border border-indigo-100 bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-600"
                      >
                        {item}
                      </span>
                    )
                  )}
                </div>
              </div>
            )}

            {loading && (
              <div className="flex min-h-[480px] flex-col items-center justify-center text-center">
                <div className="relative mb-6">
                  <div className="absolute inset-0 animate-ping rounded-full bg-indigo-200 opacity-30" />
                  <div className="relative rounded-3xl bg-indigo-50 p-7 text-indigo-600">
                    <BrainCircuit size={55} />
                  </div>
                </div>
                <Loader2
                  size={25}
                  className="mb-4 animate-spin text-indigo-600"
                />
                <h3 className="font-bold text-slate-800">
                  Qwen is thinking...
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  Your local AI model is preparing your examination paper.
                  Quality validation will run automatically.
                </p>
              </div>
            )}

            {generatedContent && (
              <div className="space-y-5">
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                  <Check size={18} />
                  AI generation completed. Review the content below.
                </div>

                <div className="whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-5 font-mono text-sm leading-7 text-slate-700">
                  {generatedContent}
                </div>

                {/* SAVE EXAMINATION */}

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={saveExam}
                    disabled={saving || savedExamId !== null}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-100 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Saving Examination...
                      </>
                    ) : savedExamId !== null ? (
                      <>
                        <Check size={18} />
                        Examination Saved
                      </>
                    ) : (
                      <>
                        <Save size={18} />
                        Save Examination to Database
                      </>
                    )}
                  </button>

                  {saveSuccess && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                      <Database size={18} />
                      {saveSuccess}
                    </div>
                  )}

                  {saveError && (
                    <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      <AlertCircle size={18} className="mt-0.5 shrink-0" />
                      {saveError}
                    </div>
                  )}
                </div>

                {/* SAVE QUESTIONS TO QUESTION BANK */}

                <div className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-indigo-100 p-3 text-indigo-700">
                      <BookOpen size={21} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">
                        Question Bank
                      </h3>
                      <p className="text-xs text-slate-500">
                        Save individual generated questions for reuse.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={saveGeneratedQuestions}
                    disabled={savingQuestions || bankSavedCount > 0}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingQuestions ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Saving Questions...
                      </>
                    ) : bankSavedCount > 0 ? (
                      <>
                        <Check size={18} />
                        Questions Saved to Bank
                      </>
                    ) : (
                      <>
                        <Database size={18} />
                        Save Generated Questions to Question Bank
                      </>
                    )}
                  </button>

                  {bankSaveSuccess && (
                    <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                      <Check size={18} className="mt-0.5 shrink-0" />
                      <span>{bankSaveSuccess}</span>
                    </div>
                  )}

                  {bankSaveError && (
                    <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      <AlertCircle size={18} className="mt-0.5 shrink-0" />
                      <span>{bankSaveError}</span>
                    </div>
                  )}

                  <p className="text-xs leading-5 text-slate-500">
                    Questions are saved as drafts. Review their wording,
                    answers and marks in the Question Bank before approving
                    or using them.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={generateExam}
                  disabled={loading || validating || saving || savingQuestions}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                >
                  <RefreshCw size={17} />
                  Generate Another Version
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* QUALITY INTELLIGENCE REPORT */}

      {generatedContent && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                <SearchCheck size={24} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Examination Quality Intelligence
                </h2>
                <p className="text-sm text-slate-500">
                  Automated examination validation report
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => validateExam(generatedContent)}
              disabled={validating}
              className="flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
            >
              {validating ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <RefreshCw size={17} />
              )}
              Recheck Exam
            </button>
          </div>

          <div className="space-y-6 p-6">
            {validating && (
              <div className="flex items-center gap-3 rounded-xl bg-indigo-50 p-4 text-sm text-indigo-700">
                <Loader2 size={20} className="animate-spin" />
                Analyzing examination quality...
              </div>
            )}

            {validationError && (
              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <AlertCircle size={20} className="shrink-0" />
                <div>
                  <p className="font-semibold">
                    Validation could not finish
                  </p>
                  <p className="mt-1">{validationError}</p>
                </div>
              </div>
            )}

            {qualityReport && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <BarChart3 size={18} />
                      Quality Score
                    </div>
                    <p className="mt-3 text-3xl font-bold text-indigo-700">
                      {score !== null ? `${score}%` : "N/A"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Preliminary automated score
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <ShieldCheck size={18} />
                      Validation Status
                    </div>
                    <p className="mt-3 text-xl font-bold capitalize text-slate-800">
                      {qualityReport.status || "Reviewed"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {qualityReport.passed_checks ?? 0} passed /{" "}
                      {qualityReport.total_checks ?? checks.length} checks
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <AlertCircle size={18} />
                      Issues Found
                    </div>
                    <p className="mt-3 text-3xl font-bold text-amber-600">
                      {qualityReport.issues?.length ?? 0}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Items requiring review
                    </p>
                  </div>
                </div>

                {checks.length > 0 && (
                  <div>
                    <h3 className="mb-3 font-bold text-slate-800">
                      Validation Checks
                    </h3>
                    <div className="space-y-3">
                      {checks.map((check, index) => {
                        const passed =
                          check.passed ??
                          check.status === "passed";

                        return (
                          <div
                            key={`${check.name || check.label || "check"}-${index}`}
                            className="flex items-start gap-3 rounded-xl border border-slate-200 p-4"
                          >
                            {passed ? (
                              <Check
                                size={20}
                                className="mt-0.5 shrink-0 text-emerald-600"
                              />
                            ) : (
                              <AlertCircle
                                size={20}
                                className="mt-0.5 shrink-0 text-amber-600"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-800">
                                {check.name || check.label || "Validation check"}
                              </p>
                              {(check.message || check.details) && (
                                <p className="mt-1 text-sm text-slate-500">
                                  {check.message || check.details}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {qualityReport.issues &&
                  qualityReport.issues.length > 0 && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
                      <div className="mb-3 flex items-center gap-2 font-bold text-amber-900">
                        <ShieldAlert size={20} />
                        Issues Requiring Attention
                      </div>
                      <ul className="space-y-2 text-sm text-amber-800">
                        {qualityReport.issues.map((issue, index) => (
                          <li key={index}>• {issue}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                {qualityReport.duplicates &&
                  qualityReport.duplicates.length > 0 && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-5">
                      <h3 className="mb-2 font-bold text-red-800">
                        Potential Duplicate Questions
                      </h3>
                      <p className="text-sm text-red-700">
                        {qualityReport.duplicates.length} potential duplicate
                        match(es) detected. Review these questions before
                        approving the examination.
                      </p>
                      <pre className="mt-3 overflow-x-auto whitespace-pre-wrap text-xs text-red-800">
                        {JSON.stringify(qualityReport.duplicates, null, 2)}
                      </pre>
                    </div>
                  )}

                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm leading-6 text-indigo-800">
                  <div className="mb-1 flex items-center gap-2 font-bold">
                    <ShieldCheck size={18} />
                    Teacher Approval Required
                  </div>
                  Automated validation is an initial quality check.
                  A teacher must still verify question accuracy,
                  syllabus coverage, difficulty, marks and answer keys.
                  A passing score does not automatically approve or
                  publish an examination.
                </div>
              </>
            )}

            {!qualityReport && !validating && !validationError && (
              <p className="text-sm text-slate-500">
                Validation has not returned a report yet. Click Recheck Exam
                to try again.
              </p>
            )}
          </div>
        </section>
      )}

      {/* FOOTER */}

      <section className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center">
        <div className="rounded-xl bg-amber-100 p-3 text-amber-700">
          <AlertCircle size={22} />
        </div>
        <div>
          <h3 className="font-semibold text-amber-900">
            Teacher Review Required
          </h3>
          <p className="mt-1 text-sm leading-6 text-amber-800">
            AI-generated questions and answer keys may contain
            inaccuracies. Verify the marks, answers, syllabus coverage
            and difficulty before approving an examination.
          </p>
        </div>
      </section>
    </main>
  );
}
