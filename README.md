# ExamGenius AI

### AI-Powered Intelligent Examination and Evaluation Platform

**MEGA AI HACKATHON 2026**

ExamGenius AI is an intelligent examination management platform designed to simplify examination creation, question generation, evaluation, and student performance analysis using Artificial Intelligence.

## 🚀 Key Features

### 1. Intelligent Study Material Analyzer

- Upload PDF and DOCX study materials.
- Extract and process educational content.
- Organize learning materials for examination preparation.

### 2. AI Examination Architect

- Generate examinations using AI.
- Configure subjects, topics, difficulty, question types, and marks.
- Generate answer keys and explanations.

### 3. Intelligent Question Bank

- Create and manage questions.
- Search and filter questions.
- Edit and delete questions.
- Store AI-generated questions.

### 4. Examination Quality Intelligence Engine

- Validate examination structure.
- Check question numbering.
- Verify marks allocation.
- Detect duplicate questions.
- Check answer-key completeness.

### 5. Multiple Examination Version Generator

- Generate Set A, Set B, and Set C.
- Store and manage examination versions.
- Review examination quality reports.

### 6. Online Examination and AI-Assisted Evaluation

- Allow students to attempt examinations.
- Collect and store student submissions.
- Evaluate answers using AI.
- Provide provisional marks and feedback.
- Allow teachers to review and approve results.

### 7. Student Performance Intelligence

- Track examination attempts.
- Display approved results.
- Calculate average performance.
- Monitor pending evaluations.

### 8. Teacher and Student Dashboard

- Separate teacher and student interfaces.
- Examination management.
- Evaluation and performance monitoring.

## 🛠️ Technology Stack

| Component            | Technology              |
| -------------------- | ----------------------- |
| Frontend             | Next.js 16              |
| Programming Language | TypeScript              |
| Styling              | Tailwind CSS            |
| UI Components        | shadcn/ui and Base UI   |
| Backend              | Python FastAPI          |
| Database             | SQLite                  |
| AI Model             | Ollama - Qwen 2.5 3B    |
| Document Processing  | PyMuPDF and python-docx |

## 📁 Project Structure

```text
hackathon/
├── app/
│   └── (dashboard)/
│       ├── student/
│       └── teacher/
├── components/
│   └── layout/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── quality.py
│   └── examgenius.db
├── types/
├── public/
├── package.json
└── README.md
```

## ⚙️ Installation and Setup

### Prerequisites

- Node.js
- Python
- Ollama
- Git

### 1. Clone the Repository

```bash
git clone YOUR_REPOSITORY_URL
cd hackathon
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Set Up Python Backend

```bash
python -m venv backend/.venv
```

Windows PowerShell:

```powershell
.\backend\.venv\Scripts\Activate.ps1
```

Install backend dependencies:

```powershell
pip install fastapi uvicorn python-multipart pymupdf python-docx requests pydantic
```

### 4. Set Up Local AI Model

Install Ollama and download the model:

```bash
ollama pull qwen2.5:3b
```

Make sure Ollama is running before using AI features.

### 5. Start the Backend

From the project root:

```powershell
.\backend\.venv\Scripts\python.exe -m uvicorn main:app --reload --app-dir backend --port 8000
```

Backend API:

http://localhost:8000

API Documentation:

http://localhost:8000/docs

### 6. Start the Frontend

Open another terminal:

```powershell
npm run dev
```

Frontend:

http://localhost:3000

## 🧠 Our Innovation

ExamGenius AI combines AI-powered examination generation with an Examination Quality Intelligence Engine.

Instead of simply generating questions, the platform also checks examination structure, marks allocation, duplicate questions, and answer-key completeness.

AI-assisted evaluation provides provisional results, while teachers retain responsibility for reviewing and approving final marks.

## 🔐 Important Notes

- AI-generated marks are provisional until reviewed by a teacher.
- Ollama provides local AI model execution.
- The current project is a hackathon prototype and requires additional authentication, authorization, and security improvements before production deployment.

## 🎯 Project Vision

To make examination management smarter, faster, more reliable, and more accessible through Artificial Intelligence.

---

**Developed for MEGA AI HACKATHON 2026.**
