# 🎓 ExamGenius AI

### Transforming Study Materials into Intelligent Examinations

<p align="center">

**AI-Powered Examination Generation · Quality Intelligence · Assisted Evaluation**

**MEGA AI HACKATHON 2026**

</p>

---

## 🌟 Project Overview

**ExamGenius AI** is an AI-powered examination management platform designed to transform how educational institutions create, manage, conduct, and evaluate examinations.

Traditional examination preparation involves manually reviewing study materials, preparing questions, checking marks distribution, creating examination sets, and evaluating student responses.

ExamGenius AI brings these processes together in one intelligent platform.

Teachers can upload educational materials, generate examinations using AI, validate question quality, manage examination sets, and review AI-assisted student evaluations. Students can access examinations and monitor their academic performance.

### Our Core Idea

> AI should not only generate examination questions. It should also help ensure that examinations are structured, relevant, balanced, and ready for teacher review.

---

## 📌 Table of Contents

- [Project Overview](#-project-overview)
- [The Problem](#-the-problem)
- [Our Solution](#-our-solution)
- [Core Features](#-core-features)
- [Our Main Innovation](#-our-main-innovation)
- [How It Works](#-how-it-works)
- [System Architecture](#-system-architecture)
- [Technology Stack](#️-technology-stack)
- [Project Structure](#-project-structure)
- [Installation and Setup](#️-installation-and-setup)
- [Security and Responsible AI](#-security-and-responsible-ai)
- [Future Roadmap](#-future-roadmap)
- [Project Vision](#-project-vision)

---

## ❗ The Problem

Examination management involves several time-consuming tasks:

| Challenge                 | Traditional Approach                      |
| ------------------------- | ----------------------------------------- |
| Study material analysis   | Manual reading and topic identification   |
| Question preparation      | Teachers create questions individually    |
| Examination quality       | Manual checking of structure and marks    |
| Multiple examination sets | Repetitive question arrangement           |
| Answer evaluation         | Time-consuming manual assessment          |
| Performance analysis      | Separate calculations and result tracking |

These challenges can increase teachers' workload and make examination preparation less efficient.

## 💡 Our Solution

ExamGenius AI introduces an integrated AI-powered examination workflow.

Instead of treating question generation as an isolated task, the platform connects material processing, question generation, quality validation, examination management, evaluation, and performance analysis.

**One platform. A connected examination lifecycle.**

---

## 🚀 Core Features

### 01. 📚 Intelligent Study Material Analyzer

Convert educational documents into a foundation for examination generation.

- Upload PDF and DOCX documents.
- Extract text from educational materials.
- Process uploaded content for AI-powered workflows.
- Organize materials for examination preparation.

### 02. 🧠 AI Examination Architect

Generate examination questions using an AI model.

- Generate questions from study materials.
- Configure examination subjects and topics.
- Support different question types and difficulty settings.
- Generate answer keys and explanations.
- Create structured examination content.

### 03. 🗂️ Intelligent Question Bank

Manage examination questions in one place.

- Store generated questions.
- Search and filter questions.
- Edit and delete questions.
- Organize questions for examination preparation.

### 04. 🛡️ Examination Quality Intelligence Engine

The quality-validation layer helps identify structural and content-related examination issues.

- Validate question numbering.
- Verify marks allocation.
- Detect duplicate questions.
- Check answer-key completeness.
- Review examination structure.
- Generate quality feedback for teacher review.

### 05. 📑 Multiple Examination Version Generator

Create and manage different examination versions.

- Generate Set A, Set B, and Set C.
- Store examination versions.
- Manage examination sets.
- Review examination quality before use.

### 06. ✍️ Online Examination and AI-Assisted Evaluation

Connect examination delivery with answer evaluation.

- Allow students to attempt examinations.
- Collect and store submissions.
- Evaluate answers using AI assistance.
- Generate provisional marks and feedback.
- Allow teachers to review and approve final results.

### 07. 📊 Student Performance Intelligence

Help teachers and students understand examination performance.

- Track examination attempts.
- Display approved results.
- Calculate average performance.
- Monitor pending evaluations.
- Present performance analytics.

### 08. 👥 Teacher and Student Dashboards

Provide separate application experiences for different user roles.

**Teacher dashboard**

- Study material management.
- Question generation.
- Question bank.
- Examination management.
- Evaluation.
- Performance analytics.

**Student dashboard**

- Examination access.
- Examination attempts.
- Performance monitoring.
- Result viewing.

### 09. 💬 AI-Powered Dashboard Insights

Insight cards provide contextual information and suggestions across application modules.

The goal is to make examination information easier to understand and help users identify areas that may need attention.

---

## 🏆 Our Main Innovation

# Examination Quality Intelligence Engine

Most AI examination tools focus primarily on generating questions.

**ExamGenius AI adds a quality-intelligence layer to the examination creation process.**

An AI-generated examination should not automatically be considered ready for publication. It should first be reviewed for quality and structure.

### Quality Validation Dimensions

| Validation Area      | What It Checks                      |
| -------------------- | ----------------------------------- |
| Question Structure   | Question numbering and organization |
| Marks Validation     | Marks allocation and consistency    |
| Duplicate Detection  | Repeated questions                  |
| Answer-Key Integrity | Missing or incomplete answers       |
| Examination Quality  | Structural issues requiring review  |

### Our Examination Workflow

```mermaid
flowchart TD
    A["Upload Study Materials"] --> B["Extract Document Content"]
    B --> C["AI Question Generation"]
    C --> D["Examination Quality Validation"]
    D --> E{"Quality Review"}
    E -->|"Needs Changes"| F["Teacher Revises Examination"]
    F --> D
    E -->|"Ready for Review"| G["Teacher Approval"]
    G --> H["Publish Examination"]
    H --> I["Student Attempts Exam"]
    I --> J["AI-Assisted Evaluation"]
    J --> K["Teacher Reviews Results"]
    K --> L["Approved Results"]
    L --> M["Performance Analytics"]
```

### Why This Matters

- Reduces repetitive examination preparation work.
- Helps identify structural errors before publication.
- Encourages better examination organization.
- Keeps teachers involved in important academic decisions.
- Connects examination creation with student performance analysis.

---

## ⚙️ How the Platform Works

```mermaid
flowchart LR
    A["Teacher"] --> B["Study Materials"]
    B --> C["AI Processing"]
    C --> D["Question Generation"]
    D --> E["Quality Validation"]
    E --> F["Teacher Review"]
    F --> G["Examination"]
    G --> H["Student"]
    H --> I["Submission"]
    I --> J["AI Evaluation"]
    J --> K["Teacher Approval"]
    K --> L["Performance Analysis"]
```

The platform combines automated processing with teacher supervision.

---

## 🏗️ System Architecture

ExamGenius AI uses a frontend-backend architecture with local AI processing and authentication services.

```mermaid
flowchart TB
    U["Users"] --> FE["Next.js Frontend"]

    FE --> AUTH["Supabase Authentication"]
    FE --> API["FastAPI Backend"]

    API --> DB[("SQLite Database")]
    API --> DOC["Document Processing"]
    API --> AI["Ollama AI Runtime"]

    DOC --> PDF["PyMuPDF"]
    DOC --> WORD["python-docx"]

    AI --> MODEL["Qwen 2.5 3B"]

    API --> RESULT["Examination and Evaluation Results"]
    RESULT --> FE
```

### Architecture Components

| Layer               | Responsibility                   |
| ------------------- | -------------------------------- |
| Frontend            | User interface and dashboards    |
| Authentication      | User login and registration      |
| Backend API         | Application logic and processing |
| Database            | Application data storage         |
| Document Processing | PDF and DOCX text extraction     |
| AI Runtime          | Local language-model execution   |
| Quality Engine      | Examination structure validation |

---

## 🛠️ Technology Stack

| Component            | Technology            |
| -------------------- | --------------------- |
| Frontend Framework   | Next.js 16            |
| UI Library           | React                 |
| Programming Language | TypeScript            |
| Styling              | Tailwind CSS          |
| UI Components        | shadcn/ui and Base UI |
| Icons                | Lucide React          |
| Animations           | Motion                |
| Backend              | Python FastAPI        |
| Database             | SQLite                |
| Authentication       | Supabase Auth         |
| AI Runtime           | Ollama                |
| AI Model             | Qwen 2.5 3B           |
| PDF Processing       | PyMuPDF               |
| DOCX Processing      | python-docx           |
| API Communication    | Fetch API             |

---

## 📁 Project Structure

```text
ExamGenius-AI/
│
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── register/
│   │
│   └── (dashboard)/
│       ├── student/
│       │   ├── exam/
│       │   └── performance/
│       │
│       ├── teacher/
│       │   ├── analytics/
│       │   ├── evaluation/
│       │   ├── exam-sets/
│       │   ├── examinations/
│       │   ├── generate/
│       │   ├── materials/
│       │   └── questions/
│       │
│       └── settings/
│
├── components/
│   ├── layout/
│   ├── insight-card.tsx
│   └── spline-scene.tsx
│
├── lib/
│   ├── api.ts
│   └── supabase/
│
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── requirements.txt
│   └── uploads/
│
├── public/
├── proxy.ts
├── package.json
└── README.md
```

_Generated database files, uploaded materials, environment files, and local dependencies are excluded from version control._

---

## 🖥️ Installation and Setup

### Prerequisites

Install the following before running the project:

- Node.js and npm
- Python
- Git
- Ollama
- A Supabase project

### 1. Clone the Repository

```bash
git clone https://github.com/mahendra211/ExamGenius-AI.git
cd ExamGenius-AI
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Configure Supabase

Create a Supabase project.

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Use your own Supabase project values.

**Never commit actual environment variables, API keys, or secret credentials.**

### 4. Set Up the Python Backend

Create a virtual environment:

```powershell
python -m venv backend/.venv
```

Activate it:

```powershell
.\backend\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r backend/requirements.txt
```

### 5. Configure the AI Model

Install Ollama and download the model:

```bash
ollama pull qwen2.5:3b
```

Ensure Ollama is running before using AI-powered features.

### 6. Start the Backend

From the project root:

```powershell
.\backend\.venv\Scripts\python.exe -m uvicorn main:app --reload --app-dir backend --port 8000
```

Backend:

`http://localhost:8000`

API documentation:

`http://localhost:8000/docs`

### 7. Start the Frontend

Open another terminal in the project root:

```powershell
npm run dev
```

Frontend:

`http://localhost:3000`

---

## 🔐 Security and Responsible AI

ExamGenius AI is designed with a teacher-supervised examination workflow.

- Supabase is used for authentication.
- Frontend API requests use authenticated access tokens.
- Environment variables are kept outside version control.
- Local database files and uploaded study materials are excluded from Git.
- AI-generated evaluation results are provisional until reviewed by a teacher.
- Teachers retain responsibility for approving final marks.

**Deployment note:** Authentication, authorization, file handling, and database security should be thoroughly tested and strengthened before production deployment.

---

## 🗺️ Future Roadmap

The following are potential future improvements, not claims that these features are already implemented.

| Planned Improvement           | Goal                                           |
| ----------------------------- | ---------------------------------------------- |
| Advanced Syllabus Mapping     | More detailed topic-level coverage analysis    |
| Improved Similarity Detection | Identify semantically similar questions        |
| Adaptive Difficulty           | Better control of examination difficulty       |
| Advanced Analytics            | More detailed student learning insights        |
| Exportable Examination Papers | PDF and DOCX examination exports               |
| Question Recommendation       | Suggest questions based on coverage gaps       |
| Enhanced Security             | Stronger authorization and deployment controls |
| Automated Test Suite          | Improve application reliability                |

---

## 🎯 Project Vision

Our vision is to make examination management more intelligent, efficient, and reliable.

We believe AI can do more than generate questions. It can assist teachers throughout the examination lifecycle, support better examination quality, and make academic performance information more useful.

**ExamGenius AI — From Study Materials to Smarter Examinations.**

---

## 👨‍💻 Project Information

**Project:** ExamGenius AI  
**Event:** MEGA AI HACKATHON 2026  
**Repository:** [GitHub - ExamGenius AI](https://github.com/mahendra211/ExamGenius-AI)

---

<p align="center">

**Built with AI, designed for better examinations.**

</p>
