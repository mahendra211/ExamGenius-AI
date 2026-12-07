
"use client";

import { useEffect, useRef, useState } from "react";
import {
  UploadCloud,
  FileText,
  File,
  X,
  CheckCircle2,
  BookOpen,
  Sparkles,
  ShieldCheck,
  Loader2,
  AlertCircle,
  Eye,
  RefreshCw,
  FileCheck,
} from "lucide-react";
import { apiFetch } from "@/lib/api";

interface Material {
  id: number;
  original_filename: string;
  saved_filename: string;
  file_type: string;
  file_size: number;
  page_count: number | null;
  extracted_characters: number;
  status: string;
  uploaded_at: string;
}

interface UploadResult extends Material {
  text_preview: string;
}

export default function StudyMaterialsPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [uploadedMaterial, setUploadedMaterial] =
    useState<UploadResult | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [loadingMaterials, setLoadingMaterials] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // FETCH MATERIALS FROM DATABASE
  async function loadMaterials() {
    setLoadingMaterials(true);

    try {
      const response = await apiFetch(
        "http://localhost:8000/api/materials"
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Unable to load materials."
        );
      }

      setMaterials(result.materials || []);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the backend."
      );
    } finally {
      setLoadingMaterials(false);
    }
  }

  // LOAD MATERIALS WHEN PAGE OPENS
  useEffect(() => {
    loadMaterials();
  }, []);

  // FILE VALIDATION
  function handleFile(file?: File) {
    if (!file) return;

    const validType =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".docx");

    if (!validType) {
      setError("Please select a PDF or DOCX file.");
      setSelectedFile(null);
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setError("File size must be 20 MB or less.");
      setSelectedFile(null);
      return;
    }

    setError("");
    setUploadedMaterial(null);
    setShowPreview(false);
    setSelectedFile(file);
  }

  // FORMAT FILE SIZE
  function formatSize(bytes: number) {
    return bytes < 1024 * 1024
      ? `${(bytes / 1024).toFixed(1)} KB`
      : `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  // FORMAT UPLOAD DATE
  function formatDate(date: string) {
    return new Date(date + "Z").toLocaleString();
  }

  // UPLOAD MATERIAL
  async function uploadMaterial() {
    if (!selectedFile) return;

    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await apiFetch(
        "http://localhost:8000/api/materials/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Upload failed."
        );
      }

      setUploadedMaterial(result.material);
      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await loadMaterials();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload material."
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-7 p-5 md:p-8">
      {/* PAGE INTRO */}
      <section>
        <div className="flex items-center gap-2 text-xs font-medium text-indigo-600">
          <BookOpen size={15} />
          EXAMGENIUS AI / MATERIALS
        </div>

        <div className="mt-3 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Study Materials
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Upload and organize learning resources for intelligent examination generation.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            <ShieldCheck size={16} />
            Secure file selection
          </div>
        </div>
      </section>

      {/* UPLOAD SECTION */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-9">
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <UploadCloud size={32} />
          </div>

          <h3 className="text-lg font-bold text-slate-900">
            Upload your study materials
          </h3>

          <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
            Select your subject notes, textbooks, or learning resources.
            ExamGenius AI will extract their readable text automatically.
          </p>

          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="mt-6 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            <span className="flex items-center gap-2">
              <UploadCloud size={17} />
              Choose a file
            </span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf"
            className="hidden"
            onChange={(event) =>
              handleFile(event.target.files?.[0])
            }
          />

          <p className="mt-4 text-xs text-slate-400">
            PDF, DOCX · Maximum size: 20 MB
          </p>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="mx-auto mt-6 flex max-w-2xl items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* SELECTED FILE */}
        {selectedFile && (
          <div className="mx-auto mt-8 max-w-2xl rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
            <div className="flex items-center gap-3">
              <FileText size={22} className="text-indigo-600" />

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {selectedFile.name}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {formatSize(selectedFile.size)}
                </p>
              </div>

              <CheckCircle2 size={20} className="text-emerald-600" />

              <button
                onClick={() => {
                  setSelectedFile(null);
                  setError("");

                  if (fileInputRef.current) {
                    fileInputRef.current.value = "";
                  }
                }}
                disabled={uploading}
                aria-label="Remove selected file"
                className="rounded-lg p-2 text-slate-400 hover:bg-white hover:text-red-500"
              >
                <X size={18} />
              </button>
            </div>

            <button
              onClick={uploadMaterial}
              disabled={uploading}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {uploading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Uploading and extracting text...
                </>
              ) : (
                <>
                  <UploadCloud size={17} />
                  Upload and Process Material
                </>
              )}
            </button>
          </div>
        )}

        {/* UPLOAD SUCCESS */}
        {uploadedMaterial && (
          <div className="mx-auto mt-8 max-w-2xl rounded-xl border border-emerald-200 bg-emerald-50/50 p-5">
            <div className="flex items-center gap-3">
              <CheckCircle2 size={23} className="text-emerald-600" />
              <div>
                <h4 className="text-sm font-bold text-emerald-800">
                  Material uploaded successfully!
                </h4>
                <p className="mt-1 text-xs text-slate-600">
                  {uploadedMaterial.original_filename}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-lg bg-white p-3">
                <p className="text-[10px] text-slate-400">File type</p>
                <p className="mt-1 text-sm font-bold text-slate-800">
                  {uploadedMaterial.file_type}
                </p>
              </div>

              <div className="rounded-lg bg-white p-3">
                <p className="text-[10px] text-slate-400">Extracted text</p>
                <p className="mt-1 text-sm font-bold text-slate-800">
                  {uploadedMaterial.extracted_characters.toLocaleString()} chars
                </p>
              </div>

              <div className="rounded-lg bg-white p-3">
                <p className="text-[10px] text-slate-400">Pages</p>
                <p className="mt-1 text-sm font-bold text-slate-800">
                  {uploadedMaterial.page_count ?? "DOCX"}
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowPreview(!showPreview)}
              className="mt-4 flex items-center gap-2 text-xs font-semibold text-indigo-700"
            >
              <Eye size={15} />
              {showPreview ? "Hide extracted text" : "View extracted text"}
            </button>

            {showPreview && (
              <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-white p-4 text-xs leading-6 text-slate-600">
                {uploadedMaterial.text_preview}
              </pre>
            )}
          </div>
        )}
      </section>

      {/* HOW IT WORKS */}
      <section>
        <div className="mb-4 flex items-center gap-2">
          <Sparkles size={18} className="text-indigo-600" />
          <h3 className="font-bold text-slate-900">
            What happens after uploading?
          </h3>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              number: "01",
              title: "Extract Content",
              description:
                "Extract text, chapters, and pages from study materials.",
              icon: File,
            },
            {
              number: "02",
              title: "Analyze Topics",
              description:
                "Identify important concepts and learning objectives.",
              icon: BookOpen,
            },
            {
              number: "03",
              title: "Generate Questions",
              description:
                "Create source-grounded examination questions.",
              icon: Sparkles,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.number}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-widest text-indigo-500">
                    STEP {item.number}
                  </span>
                  <Icon size={20} className="text-slate-400" />
                </div>

                <h4 className="mt-5 text-sm font-bold text-slate-800">
                  {item.title}
                </h4>

                <p className="mt-2 text-xs leading-6 text-slate-500">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* MATERIALS LIBRARY */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Materials Library
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Your uploaded study materials, saved in SQLite.
            </p>
          </div>

          <button
            onClick={loadMaterials}
            disabled={loadingMaterials}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              className={loadingMaterials ? "animate-spin" : ""}
            />
            Refresh Library
          </button>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-indigo-50 p-4">
            <p className="text-xs text-indigo-500">Total materials</p>
            <p className="mt-1 text-2xl font-bold text-indigo-900">
              {materials.length}
            </p>
          </div>

          <div className="rounded-xl bg-emerald-50 p-4">
            <p className="text-xs text-emerald-600">PDF files</p>
            <p className="mt-1 text-2xl font-bold text-emerald-900">
              {materials.filter((m) => m.file_type === "PDF").length}
            </p>
          </div>

          <div className="rounded-xl bg-violet-50 p-4">
            <p className="text-xs text-violet-600">DOCX files</p>
            <p className="mt-1 text-2xl font-bold text-violet-900">
              {materials.filter((m) => m.file_type === "DOCX").length}
            </p>
          </div>
        </div>

        {loadingMaterials ? (
          <div className="flex flex-col items-center py-12 text-slate-400">
            <Loader2 size={28} className="animate-spin" />
            <p className="mt-3 text-sm">Loading your materials...</p>
          </div>
        ) : materials.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center">
            <FileText size={32} className="mx-auto text-slate-300" />
            <h4 className="mt-3 text-sm font-semibold text-slate-700">
              No materials uploaded yet
            </h4>
            <p className="mt-2 text-xs text-slate-400">
              Upload your first PDF or DOCX file to get started.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {materials.map((material) => (
              <div
                key={material.id}
                className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-indigo-200 hover:bg-slate-50/50 sm:flex-row sm:items-center"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <FileText size={23} />
                </div>

                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-sm font-semibold text-slate-800">
                    {material.original_filename}
                  </h4>

                  <p className="mt-1 text-xs text-slate-500">
                    {material.file_type} · {formatSize(material.file_size)}
                    {material.page_count !== null &&
                      ` · ${material.page_count} pages`}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    Uploaded: {formatDate(material.uploaded_at)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700">
                    <FileCheck size={13} />
                    {material.status.toUpperCase()}
                  </span>

                  <span className="text-xs text-slate-500">
                    {material.extracted_characters.toLocaleString()} characters
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
