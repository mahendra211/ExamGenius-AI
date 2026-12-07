
import os
import json
import re
from pathlib import Path
from uuid import uuid4

import fitz
import requests
from docx import Document
from dotenv import load_dotenv

from fastapi import FastAPI, UploadFile, File, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from database import initialize_database, get_connection
from quality import validate_exam_content


# ==================================================
# APPLICATION CONFIGURATION
# ==================================================

app = FastAPI(
    title="ExamGenius AI API",
    version="1.1.0",
    description="Intelligent Examination Platform Backend",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BASE_DIR.parent
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "qwen2.5:3b"

load_dotenv(PROJECT_DIR / ".env.local")

SUPABASE_URL = os.getenv("NEXT_PUBLIC_SUPABASE_URL")
SUPABASE_PUBLISHABLE_KEY = os.getenv(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
)


# ==================================================
# SUPABASE AUTHENTICATION
# ==================================================

def verify_supabase_user(token: str):
    if not SUPABASE_URL or not SUPABASE_PUBLISHABLE_KEY:
        raise HTTPException(
            status_code=503,
            detail="Supabase authentication is not configured.",
        )

    try:
        response = requests.get(
            f"{SUPABASE_URL}/auth/v1/user",
            headers={
                "apikey": SUPABASE_PUBLISHABLE_KEY,
                "Authorization": f"Bearer {token}",
            },
            timeout=10,
        )
    except requests.RequestException:
        raise HTTPException(
            status_code=503,
            detail="Could not verify login with Supabase.",
        )

    if response.status_code != 200:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired login session.",
        )

    user_data = response.json()
    user_id = user_data.get("id")

    try:
        profile_response = requests.get(
            f"{SUPABASE_URL}/rest/v1/profiles",
            params={
                "id": f"eq.{user_id}",
                "select": "id,full_name,role",
            },
            headers={
                "apikey": SUPABASE_PUBLISHABLE_KEY,
                "Authorization": f"Bearer {token}",
            },
            timeout=10,
        )
    except requests.RequestException:
        raise HTTPException(
            status_code=503,
            detail="Could not load user profile.",
        )

    if profile_response.status_code != 200:
        raise HTTPException(
            status_code=403,
            detail="Could not verify user role.",
        )

    profiles = profile_response.json()

    if not profiles:
        raise HTTPException(
            status_code=403,
            detail="User profile not found.",
        )

    profile = profiles[0]

    return {
        "id": user_id,
        "email": user_data.get("email"),
        "full_name": profile.get("full_name", ""),
        "role": profile.get("role", "student"),
    }


# ==================================================
# AUTHENTICATION MIDDLEWARE
# ==================================================


@app.middleware("http")
async def authenticate_api_requests(request: Request, call_next):
    path = request.url.path

    # Allow CORS preflight requests without authentication.
    # CORSMiddleware will handle the OPTIONS response.
    if request.method == "OPTIONS":
        return await call_next(request)

    # Public routes do not require authentication.
    if path in ("/", "/api/health") or not path.startswith("/api/"):
        return await call_next(request)

    authorization = request.headers.get("Authorization", "")

    if not authorization.startswith("Bearer "):
        return JSONResponse(
            status_code=401,
            content={"detail": "Authentication required."},
        )

    token = authorization.split(" ", 1)[1].strip()

    if not token:
        return JSONResponse(
            status_code=401,
            content={"detail": "Authentication token is missing."},
        )

    try:
        user = verify_supabase_user(token)

    except HTTPException as error:
        return JSONResponse(
            status_code=error.status_code,
            content={"detail": error.detail},
        )

    except Exception:
        return JSONResponse(
            status_code=503,
            content={
                "detail": "Authentication service is temporarily unavailable."
            },
        )

    role = user.get("role", "student")

    if path.startswith("/api/student/"):
        if role not in ("student", "admin"):
            return JSONResponse(
                status_code=403,
                content={"detail": "Student or admin access required."},
            )

    elif role not in ("teacher", "admin"):
        return JSONResponse(
            status_code=403,
            content={"detail": "Teacher or admin access required."},
        )

    request.state.user = user

    return await call_next(request)



# ==================================================
# DATABASE AND OWNERSHIP HELPERS
# ==================================================

@app.on_event("startup")
def startup_event():
    initialize_database()


def get_current_user(request: Request):
    user = getattr(request.state, "user", None)

    if not user or not user.get("id"):
        raise HTTPException(
            status_code=401,
            detail="Authentication required.",
        )

    return user


def get_owner_filter(user, column="owner_user_id"):
    if user.get("role") == "admin":
        return "", []

    return f" AND {column} = ?", [user["id"]]


def verify_record_owner(record, user, owner_column="owner_user_id"):
    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Record not found.",
        )

    if user.get("role") == "admin":
        return

    if record[owner_column] != user["id"]:
        raise HTTPException(
            status_code=404,
            detail="Record not found.",
        )


# ==================================================
# REQUEST MODELS
# ==================================================

class AIGenerationRequest(BaseModel):
    prompt: str = Field(min_length=1)


class ExamValidationRequest(BaseModel):
    content: str
    expected_question_count: int | None = None
    expected_total_marks: int | None = None


class ExamSaveRequest(BaseModel):
    title: str
    subject: str
    topic: str = ""
    question_type: str = "Mixed"
    difficulty: str = "Medium"
    total_marks: int = Field(gt=0)
    question_count: int = Field(gt=0)
    duration_minutes: int = Field(gt=0)
    content: str
    quality_report: dict | None = None


class ExamSetGenerationRequest(BaseModel):
    set_name: str = Field(pattern=r"^Set [ABC]$")


class QuestionCreateRequest(BaseModel):
    question_text: str = Field(min_length=1)
    subject: str = Field(min_length=1)
    topic: str = ""
    question_type: str = "Short Answer"
    difficulty: str = "Medium"
    marks: int = Field(gt=0)
    answer: str = ""
    explanation: str = ""


class ExamSubmissionRequest(BaseModel):
    answers: dict[str, str]


class TeacherApprovalRequest(BaseModel):
    action: str = Field(pattern=r"^(approve|reject)$")
    final_marks: float | None = Field(default=None, ge=0)
    feedback: str = ""


# ==================================================
# AI HELPER
# ==================================================

def generate_ai_text(prompt: str):
    try:
        response = requests.post(
            OLLAMA_URL,
            json={
                "model": OLLAMA_MODEL,
                "prompt": prompt,
                "stream": False,
                "options": {"temperature": 0.3},
            },
            timeout=300,
        )

        response.raise_for_status()

        generated_text = response.json().get("response", "").strip()

        if not generated_text:
            raise HTTPException(
                status_code=502,
                detail="AI returned an empty response.",
            )

        return generated_text

    except requests.RequestException as error:
        raise HTTPException(
            status_code=503,
            detail=f"Could not connect to Ollama: {str(error)}",
        )


# ==================================================
# HEALTH CHECK
# ==================================================

@app.get("/")
def root():
    return {
        "success": True,
        "message": "ExamGenius AI API is running.",
    }


@app.get("/api/health")
def health_check():
    return {
        "success": True,
        "status": "healthy",
        "service": "ExamGenius AI API",
    }


# ==================================================
# TEXT EXTRACTION
# ==================================================

def extract_pdf_text(file_path: Path):
    text_parts = []

    with fitz.open(file_path) as pdf:
        page_count = len(pdf)

        for page in pdf:
            text_parts.append(page.get_text())

    return "\n".join(text_parts), page_count


def extract_docx_text(file_path: Path):
    document = Document(file_path)

    paragraphs = [
        paragraph.text
        for paragraph in document.paragraphs
        if paragraph.text.strip()
    ]

    return "\n".join(paragraphs)


# ==================================================
# STUDY MATERIALS
# ==================================================

@app.post("/api/materials/upload")
async def upload_material(
    request: Request,
    file: UploadFile = File(...),
):
    user = get_current_user(request)

    original_filename = file.filename or "uploaded_file"
    extension = Path(original_filename).suffix.lower()

    if extension not in [".pdf", ".docx"]:
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported.",
        )

    file_bytes = await file.read()

    if not file_bytes:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty.",
        )

    if len(file_bytes) > 20 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="File size exceeds the 20 MB limit.",
        )

    saved_filename = f"{uuid4().hex}{extension}"
    file_path = UPLOAD_DIR / saved_filename

    try:
        file_path.write_bytes(file_bytes)

        if extension == ".pdf":
            extracted_text, page_count = extract_pdf_text(file_path)
        else:
            extracted_text = extract_docx_text(file_path)
            page_count = None

        if not extracted_text.strip():
            raise HTTPException(
                status_code=400,
                detail="No readable text was found in the uploaded file.",
            )

        connection = get_connection()

        try:
            cursor = connection.execute(
                """
                INSERT INTO materials (
                    original_filename,
                    saved_filename,
                    file_type,
                    file_size,
                    page_count,
                    extracted_characters,
                    extracted_text,
                    status,
                    owner_user_id
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    original_filename,
                    saved_filename,
                    extension.replace(".", ""),
                    len(file_bytes),
                    page_count,
                    len(extracted_text),
                    extracted_text,
                    "ready",
                    user["id"],
                ),
            )

            material_id = cursor.lastrowid
            connection.commit()

        finally:
            connection.close()

        return {
            "success": True,
            "message": "Study material uploaded successfully.",
            "material": {
                "id": material_id,
                "original_filename": original_filename,
                "file_type": extension.replace(".", ""),
                "file_size": len(file_bytes),
                "page_count": page_count,
                "extracted_characters": len(extracted_text),
                "status": "ready",
            },
        }

    except HTTPException:
        file_path.unlink(missing_ok=True)
        raise

    except Exception as error:
        file_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=500,
            detail=f"Material upload failed: {str(error)}",
        )


@app.get("/api/materials")
def get_materials(request: Request):
    user = get_current_user(request)
    connection = get_connection()

    try:
        owner_filter, parameters = get_owner_filter(user)

        rows = connection.execute(
            f"""
            SELECT
                id,
                original_filename,
                file_type,
                file_size,
                page_count,
                extracted_characters,
                status,
                uploaded_at
            FROM materials
            WHERE 1 = 1 {owner_filter}
            ORDER BY uploaded_at DESC
            """,
            parameters,
        ).fetchall()

        return {
            "success": True,
            "total": len(rows),
            "materials": [dict(row) for row in rows],
        }

    finally:
        connection.close()


# ==================================================
# AI EXAM GENERATION AND VALIDATION
# ==================================================

@app.post("/api/ai/generate")
def generate_exam(request: AIGenerationRequest):
    generated_text = generate_ai_text(request.prompt)

    return {
        "success": True,
        "content": generated_text,
        "model": OLLAMA_MODEL,
    }


@app.post("/api/ai/validate-exam")
def validate_exam(request: ExamValidationRequest):
    return validate_exam_content(
        content=request.content,
        expected_questions=request.expected_question_count,
        expected_total_marks=request.expected_total_marks,
    )


# ==================================================
# EXAMINATIONS
# ==================================================

@app.post("/api/exams")
def save_exam(request: ExamSaveRequest, http_request: Request):
    user = get_current_user(http_request)
    connection = get_connection()

    try:
        cursor = connection.execute(
            """
            INSERT INTO exams (
                title, subject, topic, question_type, difficulty,
                total_marks, question_count, duration_minutes,
                content, quality_report, status, owner_user_id
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                request.title,
                request.subject,
                request.topic,
                request.question_type,
                request.difficulty,
                request.total_marks,
                request.question_count,
                request.duration_minutes,
                request.content,
                json.dumps(request.quality_report)
                if request.quality_report is not None else None,
                "draft",
                user["id"],
            ),
        )

        exam_id = cursor.lastrowid
        connection.commit()

        return {
            "success": True,
            "message": "Examination saved successfully.",
            "exam_id": exam_id,
            "status": "draft",
            "exam": {
                "id": exam_id,
                "title": request.title,
                "subject": request.subject,
                "topic": request.topic,
                "question_type": request.question_type,
                "difficulty": request.difficulty,
                "total_marks": request.total_marks,
                "question_count": request.question_count,
                "duration_minutes": request.duration_minutes,
                "status": "draft",
            },
        }

    except Exception as error:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Could not save examination: {str(error)}",
        )

    finally:
        connection.close()


@app.get("/api/exams")
def get_exams(request: Request):
    user = get_current_user(request)
    connection = get_connection()

    try:
        owner_filter, parameters = get_owner_filter(user)

        rows = connection.execute(
            f"""
            SELECT *
            FROM exams
            WHERE 1 = 1 {owner_filter}
            ORDER BY created_at DESC
            """,
            parameters,
        ).fetchall()

        return {
            "success": True,
            "total": len(rows),
            "exams": [dict(row) for row in rows],
        }

    finally:
        connection.close()


@app.get("/api/exams/{exam_id}")
def get_exam(exam_id: int, request: Request):
    user = get_current_user(request)
    connection = get_connection()

    try:
        owner_filter, parameters = get_owner_filter(user)

        exam = connection.execute(
            f"""
            SELECT *
            FROM exams
            WHERE id = ? {owner_filter}
            """,
            [exam_id, *parameters],
        ).fetchone()

        if not exam:
            raise HTTPException(
                status_code=404,
                detail="Examination not found.",
            )

        return {
            "success": True,
            "exam": dict(exam),
        }

    finally:
        connection.close()


@app.delete("/api/exams/{exam_id}")
def delete_exam(exam_id: int, request: Request):
    user = get_current_user(request)
    connection = get_connection()

    try:
        owner_filter, parameters = get_owner_filter(user)

        exam = connection.execute(
            f"""
            SELECT id, status
            FROM exams
            WHERE id = ? {owner_filter}
            """,
            [exam_id, *parameters],
        ).fetchone()

        if not exam:
            raise HTTPException(
                status_code=404,
                detail="Examination not found.",
            )

        if exam["status"] != "draft":
            raise HTTPException(
                status_code=400,
                detail="Only draft examinations can be deleted.",
            )

        connection.execute(
            "DELETE FROM exam_sets WHERE exam_id = ?",
            (exam_id,),
        )

        connection.execute(
            f"""
            DELETE FROM exams
            WHERE id = ? {owner_filter}
            """,
            [exam_id, *parameters],
        )

        connection.commit()

        return {
            "success": True,
            "message": "Examination deleted successfully.",
        }

    except HTTPException:
        raise

    except Exception as error:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Could not delete examination: {str(error)}",
        )

    finally:
        connection.close()


# ==================================================
# EXAMINATION SET GENERATOR
# ==================================================

@app.post("/api/exams/{exam_id}/sets")
def generate_exam_set(
    exam_id: int,
    request: ExamSetGenerationRequest,
    http_request: Request,
):
    user = get_current_user(http_request)
    connection = get_connection()

    try:
        owner_filter, owner_parameters = get_owner_filter(user)

        exam = connection.execute(
            f"""
            SELECT *
            FROM exams
            WHERE id = ? {owner_filter}
            """,
            [exam_id, *owner_parameters],
        ).fetchone()

        if exam is None:
            raise HTTPException(
                status_code=404,
                detail="Original examination not found.",
            )

        existing_set = connection.execute(
            """
            SELECT id
            FROM exam_sets
            WHERE exam_id = ? AND set_name = ?
            """,
            (exam_id, request.set_name),
        ).fetchone()

        if existing_set:
            raise HTTPException(
                status_code=409,
                detail=f"{request.set_name} already exists for this examination.",
            )

        exam = dict(exam)
        question_count = exam["question_count"]
        total_marks = exam["total_marks"]

        if not question_count or question_count <= 0:
            raise HTTPException(
                status_code=400,
                detail="Examination has an invalid question count.",
            )

        base_marks = total_marks // question_count
        remainder = total_marks % question_count

        marks_distribution = [
            base_marks + (1 if index < remainder else 0)
            for index in range(question_count)
        ]

        marks_instructions = "\n".join(
            f"Question {index + 1}: {mark} marks"
            for index, mark in enumerate(marks_distribution)
        )

        prompt = f"""
You are an expert examination paper setter.

Generate a NEW examination version using the original examination
as your reference.

EXAMINATION DETAILS:

Subject: {exam['subject']}
Topic: {exam['topic']}
Question Type: {exam['question_type']}
Difficulty: {exam['difficulty']}
Total Marks: {total_marks}
Number of Questions: {question_count}
Duration: {exam['duration_minutes']} minutes

NEW VERSION: {request.set_name}

ORIGINAL EXAMINATION:
{exam['content']}

MANDATORY MARKS DISTRIBUTION:

{marks_instructions}

The marks distribution above is compulsory.
Do not change these values.
Every question must contain its own explicit Marks field.
The sum of all question marks must equal {total_marks}.

IMPORTANT REQUIREMENTS:

1. Generate exactly {question_count} questions.
2. Create new questions, not copied questions.
3. Preserve the original subject and topic coverage.
4. Maintain comparable difficulty.
5. Preserve the original question types where possible.
6. Follow the exact marks distribution above.
7. Include correct answers in the answer key.
8. Avoid duplicate questions.
9. Do not add unrelated explanations.
10. Use continuous question numbering.
11. Include the exact heading EXAMINATION QUESTION PAPER.
12. Include subject, topic, total marks and duration.
13. Never omit the Marks field.
14. Do not add extra questions.

USE THIS EXACT OUTPUT FORMAT:

EXAMINATION QUESTION PAPER

# {request.set_name}

Subject: {exam['subject']}
Topic: {exam['topic']}
Total Marks: {total_marks}
Duration: {exam['duration_minutes']} minutes

## SECTION A: QUESTIONS

### Question 1:
**Question:** Write the question here.
**Question Type:** Short Answer
**Marks:** {marks_distribution[0]}

Continue with all questions using their exact assigned marks.

## SECTION B: ANSWER KEY

### Question 1:
**Answer:** Write the correct answer here.
**Answer Points:** Important points.

Continue for every question.

## SECTION C: EXAMINATION SUMMARY

Total Marks: {total_marks}
Number of Questions: {question_count}
Duration: {exam['duration_minutes']} minutes

IMPORTANT:
The final marks must add up to exactly {total_marks}.
Return only the examination paper.
"""

        generated_content = generate_ai_text(prompt)

        if not re.search(
            r"EXAMINATION\s+QUESTION\s+PAPER",
            generated_content,
            re.IGNORECASE,
        ):
            generated_content = (
                "EXAMINATION QUESTION PAPER\n\n"
                + generated_content
            )

        quality_report = validate_exam_content(
            content=generated_content,
            expected_questions=question_count,
            expected_total_marks=total_marks,
        )

        cursor = connection.execute(
            """
            INSERT INTO exam_sets (
                exam_id, set_name, content, quality_report
            )
            VALUES (?, ?, ?, ?)
            """,
            (
                exam_id,
                request.set_name,
                generated_content,
                json.dumps(quality_report),
            ),
        )

        set_id = cursor.lastrowid
        connection.commit()

        return {
            "success": True,
            "message": f"{request.set_name} generated and saved successfully.",
            "exam_set": {
                "id": set_id,
                "exam_id": exam_id,
                "set_name": request.set_name,
                "content": generated_content,
                "quality_report": quality_report,
                "marks_distribution": marks_distribution,
            },
        }

    except HTTPException:
        raise

    except Exception as error:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Could not generate examination set: {str(error)}",
        )

    finally:
        connection.close()


@app.get("/api/exams/{exam_id}/sets")
def get_exam_sets(exam_id: int, request: Request):
    user = get_current_user(request)
    connection = get_connection()

    try:
        owner_filter, parameters = get_owner_filter(user)

        exam = connection.execute(
            f"""
            SELECT id
            FROM exams
            WHERE id = ? {owner_filter}
            """,
            [exam_id, *parameters],
        ).fetchone()

        if exam is None:
            raise HTTPException(
                status_code=404,
                detail="Examination not found.",
            )

        rows = connection.execute(
            """
            SELECT *
            FROM exam_sets
            WHERE exam_id = ?
            ORDER BY set_name
            """,
            (exam_id,),
        ).fetchall()

        sets = []

        for row in rows:
            item = dict(row)

            if item.get("quality_report"):
                try:
                    item["quality_report"] = json.loads(
                        item["quality_report"]
                    )
                except (json.JSONDecodeError, TypeError):
                    item["quality_report"] = None

            sets.append(item)

        return {
            "success": True,
            "total": len(sets),
            "exam_sets": sets,
        }

    finally:
        connection.close()


@app.get("/api/exams/{exam_id}/sets/{set_id}")
def get_exam_set(exam_id: int, set_id: int, request: Request):
    user = get_current_user(request)
    connection = get_connection()

    try:
        owner_filter, parameters = get_owner_filter(user)

        exam = connection.execute(
            f"""
            SELECT id
            FROM exams
            WHERE id = ? {owner_filter}
            """,
            [exam_id, *parameters],
        ).fetchone()

        if exam is None:
            raise HTTPException(
                status_code=404,
                detail="Examination not found.",
            )

        row = connection.execute(
            """
            SELECT *
            FROM exam_sets
            WHERE id = ? AND exam_id = ?
            """,
            (set_id, exam_id),
        ).fetchone()

        if row is None:
            raise HTTPException(
                status_code=404,
                detail="Examination set not found.",
            )

        exam_set = dict(row)

        if exam_set.get("quality_report"):
            try:
                exam_set["quality_report"] = json.loads(
                    exam_set["quality_report"]
                )
            except (json.JSONDecodeError, TypeError):
                exam_set["quality_report"] = None

        return {
            "success": True,
            "exam_set": exam_set,
        }

    finally:
        connection.close()


# ==================================================
# QUESTION BANK
# ==================================================

@app.post("/api/questions")
def create_question(request: QuestionCreateRequest, http_request: Request):
    user = get_current_user(http_request)
    connection = get_connection()

    try:
        cursor = connection.execute(
            """
            INSERT INTO questions (
                question_text, subject, topic, question_type,
                difficulty, marks, answer, explanation,
                status, owner_user_id
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                request.question_text.strip(),
                request.subject.strip(),
                request.topic.strip(),
                request.question_type,
                request.difficulty,
                request.marks,
                request.answer,
                request.explanation,
                "draft",
                user["id"],
            ),
        )

        question_id = cursor.lastrowid
        connection.commit()

        return {
            "success": True,
            "message": "Question added successfully.",
            "question_id": question_id,
            "status": "draft",
        }

    except Exception as error:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Could not add question: {str(error)}",
        )

    finally:
        connection.close()


@app.get("/api/questions")
def get_questions(
    request: Request,
    search: str = "",
    subject: str = "",
    topic: str = "",
    difficulty: str = "",
    question_type: str = "",
):
    user = get_current_user(request)
    connection = get_connection()

    try:
        owner_filter, parameters = get_owner_filter(user)

        query = f"""
            SELECT *
            FROM questions
            WHERE 1 = 1 {owner_filter}
        """

        parameters = list(parameters)

        if search.strip():
            query += """
                AND (
                    question_text LIKE ?
                    OR answer LIKE ?
                    OR explanation LIKE ?
                )
            """
            search_value = f"%{search.strip()}%"
            parameters.extend([
                search_value,
                search_value,
                search_value,
            ])

        if subject.strip():
            query += " AND subject LIKE ?"
            parameters.append(f"%{subject.strip()}%")

        if topic.strip():
            query += " AND topic LIKE ?"
            parameters.append(f"%{topic.strip()}%")

        if difficulty.strip():
            query += " AND difficulty = ?"
            parameters.append(difficulty.strip())

        if question_type.strip():
            query += " AND question_type = ?"
            parameters.append(question_type.strip())

        query += " ORDER BY created_at DESC"

        rows = connection.execute(query, parameters).fetchall()

        return {
            "success": True,
            "total": len(rows),
            "questions": [dict(row) for row in rows],
        }

    finally:
        connection.close()


@app.get("/api/questions/{question_id}")
def get_question(question_id: int, request: Request):
    user = get_current_user(request)
    connection = get_connection()

    try:
        owner_filter, parameters = get_owner_filter(user)

        row = connection.execute(
            f"""
            SELECT *
            FROM questions
            WHERE id = ? {owner_filter}
            """,
            [question_id, *parameters],
        ).fetchone()

        if row is None:
            raise HTTPException(
                status_code=404,
                detail="Question not found.",
            )

        return {
            "success": True,
            "question": dict(row),
        }

    finally:
        connection.close()


@app.put("/api/questions/{question_id}")
def update_question(
    question_id: int,
    request: QuestionCreateRequest,
    http_request: Request,
):
    user = get_current_user(http_request)
    connection = get_connection()

    try:
        owner_filter, parameters = get_owner_filter(user)

        question = connection.execute(
            f"""
            SELECT id
            FROM questions
            WHERE id = ? {owner_filter}
            """,
            [question_id, *parameters],
        ).fetchone()

        if question is None:
            raise HTTPException(
                status_code=404,
                detail="Question not found.",
            )

        connection.execute(
            f"""
            UPDATE questions
            SET
                question_text = ?,
                subject = ?,
                topic = ?,
                question_type = ?,
                difficulty = ?,
                marks = ?,
                answer = ?,
                explanation = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ? {owner_filter}
            """,
            [
                request.question_text.strip(),
                request.subject.strip(),
                request.topic.strip(),
                request.question_type,
                request.difficulty,
                request.marks,
                request.answer,
                request.explanation,
                question_id,
                *parameters,
            ],
        )

        connection.commit()

        return {
            "success": True,
            "message": "Question updated successfully.",
            "question_id": question_id,
        }

    except HTTPException:
        raise

    except Exception as error:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Could not update question: {str(error)}",
        )

    finally:
        connection.close()


@app.delete("/api/questions/{question_id}")
def delete_question(question_id: int, request: Request):
    user = get_current_user(request)
    connection = get_connection()

    try:
        owner_filter, parameters = get_owner_filter(user)

        question = connection.execute(
            f"""
            SELECT id, status
            FROM questions
            WHERE id = ? {owner_filter}
            """,
            [question_id, *parameters],
        ).fetchone()

        if question is None:
            raise HTTPException(
                status_code=404,
                detail="Question not found.",
            )

        if (question["status"] or "").lower() != "draft":
            raise HTTPException(
                status_code=403,
                detail="Only draft questions can be deleted.",
            )

        connection.execute(
            f"""
            DELETE FROM questions
            WHERE id = ? {owner_filter}
            """,
            [question_id, *parameters],
        )

        connection.commit()

        return {
            "success": True,
            "message": "Draft question deleted successfully.",
            "question_id": question_id,
        }

    except HTTPException:
        raise

    except Exception as error:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Could not delete question: {str(error)}",
        )

    finally:
        connection.close()


# ==================================================
# STUDENT EXAMINATION
# ==================================================

@app.get("/api/student/exams/{exam_id}")
def get_student_exam(exam_id: int):
    connection = get_connection()

    try:
        exam = connection.execute(
            """
            SELECT
                id, title, subject, topic, total_marks,
                question_count, duration_minutes, content, status
            FROM exams
            WHERE id = ?
            """,
            (exam_id,),
        ).fetchone()

        if exam is None:
            raise HTTPException(
                status_code=404,
                detail="Examination not found.",
            )

        if exam["status"] != "published":
            raise HTTPException(
                status_code=403,
                detail="This examination is not published yet.",
            )

        content = re.split(
            r"##\s*(?:SECTION B: ANSWER KEY|ANSWER KEY)\b",
            exam["content"],
            maxsplit=1,
            flags=re.IGNORECASE,
        )[0]

        return {
            "success": True,
            "exam": {
                "id": exam["id"],
                "title": exam["title"],
                "subject": exam["subject"],
                "topic": exam["topic"],
                "total_marks": exam["total_marks"],
                "question_count": exam["question_count"],
                "duration_minutes": exam["duration_minutes"],
                "content": content,
            },
        }

    finally:
        connection.close()


# ==================================================
# PUBLISH EXAMINATION
# ==================================================

@app.put("/api/exams/{exam_id}/publish")
def publish_exam(exam_id: int, request: Request):
    user = get_current_user(request)
    connection = get_connection()

    try:
        owner_filter, parameters = get_owner_filter(user)

        exam = connection.execute(
            f"""
            SELECT id, title, status
            FROM exams
            WHERE id = ? {owner_filter}
            """,
            [exam_id, *parameters],
        ).fetchone()

        if exam is None:
            raise HTTPException(
                status_code=404,
                detail="Examination not found.",
            )

        if exam["status"] == "published":
            raise HTTPException(
                status_code=409,
                detail="Examination is already published.",
            )

        connection.execute(
            f"""
            UPDATE exams
            SET status = 'published'
            WHERE id = ? {owner_filter}
            """,
            [exam_id, *parameters],
        )

        connection.commit()

        return {
            "success": True,
            "message": "Examination published successfully.",
            "exam_id": exam_id,
            "title": exam["title"],
            "status": "published",
        }

    except HTTPException:
        raise

    except Exception as error:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Could not publish examination: {str(error)}",
        )

    finally:
        connection.close()


# ==================================================
# STUDENT EXAM SUBMISSION
# ==================================================

@app.post("/api/student/exams/{exam_id}/submit")
def submit_student_exam(
    exam_id: int,
    request: ExamSubmissionRequest,
    http_request: Request,
):
    user = get_current_user(http_request)
    connection = get_connection()

    try:
        exam = connection.execute(
            """
            SELECT id, status
            FROM exams
            WHERE id = ?
            """,
            (exam_id,),
        ).fetchone()

        if exam is None:
            raise HTTPException(
                status_code=404,
                detail="Examination not found.",
            )

        if exam["status"] != "published":
            raise HTTPException(
                status_code=403,
                detail="This examination is not published.",
            )

        student_name = (
            user.get("full_name") or ""
        ).strip()

        if not student_name:
            raise HTTPException(
                status_code=400,
                detail="Your account profile must have a display name before submitting.",
            )

        cursor = connection.execute(
            """
            INSERT INTO exam_attempts (
                exam_id,
                student_name,
                answers_json,
                obtained_marks,
                teacher_status,
                student_user_id
            )
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                exam_id,
                student_name,
                json.dumps(request.answers),
                0,
                "pending",
                user["id"],
            ),
        )

        attempt_id = cursor.lastrowid
        connection.commit()

        return {
            "success": True,
            "message": "Examination submitted successfully.",
            "attempt_id": attempt_id,
            "status": "pending",
            "obtained_marks": 0,
        }

    except HTTPException:
        raise

    except Exception as error:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Could not submit examination: {str(error)}",
        )

    finally:
        connection.close()


# ==================================================
# TEACHER: VIEW STUDENT SUBMISSIONS
# ==================================================

@app.get("/api/teacher/exams/{exam_id}/submissions")
def get_exam_submissions(exam_id: int, request: Request):
    user = get_current_user(request)
    connection = get_connection()

    try:
        owner_filter, parameters = get_owner_filter(user, "e.owner_user_id")

        exam = connection.execute(
            f"""
            SELECT e.id
            FROM exams e
            WHERE e.id = ? {owner_filter}
            """,
            [exam_id, *parameters],
        ).fetchone()

        if exam is None:
            raise HTTPException(
                status_code=404,
                detail="Examination not found.",
            )

        rows = connection.execute(
            """
            SELECT
                ea.id,
                ea.exam_id,
                ea.student_name,
                ea.answers_json,
                ea.obtained_marks,
                ea.evaluation_json,
                ea.teacher_status,
                ea.submitted_at
            FROM exam_attempts ea
            WHERE ea.exam_id = ?
            ORDER BY ea.submitted_at DESC
            """,
            (exam_id,),
        ).fetchall()

        submissions = []

        for row in rows:
            item = dict(row)

            try:
                item["answers"] = json.loads(
                    item.pop("answers_json")
                )
            except (json.JSONDecodeError, TypeError):
                item["answers"] = {}

            if item.get("evaluation_json"):
                try:
                    item["evaluation"] = json.loads(
                        item["evaluation_json"]
                    )
                except (json.JSONDecodeError, TypeError):
                    item["evaluation"] = None
            else:
                item["evaluation"] = None

            submissions.append(item)

        return {
            "success": True,
            "total": len(submissions),
            "submissions": submissions,
        }

    finally:
        connection.close()


# ==================================================
# AI-ASSISTED STUDENT EVALUATION
# ==================================================

@app.post("/api/teacher/submissions/{attempt_id}/evaluate")
def evaluate_student_submission(
    attempt_id: int,
    request: Request,
):
    user = get_current_user(request)
    connection = get_connection()

    try:
        owner_filter, parameters = get_owner_filter(
            user,
            "e.owner_user_id",
        )

        attempt = connection.execute(
            f"""
            SELECT
                ea.id,
                ea.exam_id,
                ea.student_name,
                ea.answers_json,
                e.title,
                e.subject,
                e.total_marks,
                e.content
            FROM exam_attempts ea
            JOIN exams e ON e.id = ea.exam_id
            WHERE ea.id = ? {owner_filter}
            """,
            [attempt_id, *parameters],
        ).fetchone()

        if attempt is None:
            raise HTTPException(
                status_code=404,
                detail="Student submission not found.",
            )

        student_answers = json.loads(attempt["answers_json"])

        prompt = f"""
You are an examination evaluation assistant.

Evaluate the student's answers using the official answer key.

EXAMINATION:
{attempt['title']}

SUBJECT:
{attempt['subject']}

TOTAL MARKS:
{attempt['total_marks']}

OFFICIAL QUESTION PAPER AND ANSWER KEY:
{attempt['content']}

STUDENT:
{attempt['student_name']}

STUDENT ANSWERS:
{json.dumps(student_answers, ensure_ascii=False)}

EVALUATION RULES:
1. Evaluate each answer fairly.
2. Award marks according to correctness and relevance.
3. Accept equivalent correct explanations.
4. Do not award marks for incorrect or irrelevant answers.
5. Never exceed the total examination marks.
6. Give brief feedback for each answer.
7. Return valid JSON only.

REQUIRED JSON FORMAT:
{{
    "obtained_marks": 0,
    "total_marks": {attempt['total_marks']},
    "question_results": [
        {{
            "question": "Question number",
            "awarded_marks": 0,
            "feedback": "Evaluation feedback"
        }}
    ],
    "overall_feedback": "Overall student performance"
}}
"""

        ai_response = generate_ai_text(prompt)
        match = re.search(r"\{.*\}", ai_response, re.DOTALL)

        if not match:
            raise HTTPException(
                status_code=502,
                detail="AI did not return valid evaluation JSON.",
            )

        try:
            evaluation = json.loads(match.group())
            obtained_marks = float(evaluation["obtained_marks"])
        except (json.JSONDecodeError, KeyError, TypeError, ValueError):
            raise HTTPException(
                status_code=502,
                detail="AI returned an invalid evaluation format.",
            )

        total_marks = attempt["total_marks"]

        if not 0 <= obtained_marks <= total_marks:
            raise HTTPException(
                status_code=502,
                detail="AI returned marks outside the allowed range.",
            )

        evaluation["obtained_marks"] = obtained_marks
        evaluation["total_marks"] = total_marks
        evaluation["teacher_review_required"] = True

        connection.execute(
            """
            UPDATE exam_attempts
            SET
                obtained_marks = ?,
                evaluation_json = ?,
                teacher_status = 'review_required'
            WHERE id = ?
            """,
            (
                obtained_marks,
                json.dumps(evaluation, ensure_ascii=False),
                attempt_id,
            ),
        )

        connection.commit()

        return {
            "success": True,
            "message": "AI evaluation completed. Teacher review is required.",
            "attempt_id": attempt_id,
            "obtained_marks": obtained_marks,
            "total_marks": total_marks,
            "teacher_status": "review_required",
            "evaluation": evaluation,
        }

    except HTTPException:
        raise

    except Exception as error:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Evaluation failed: {str(error)}",
        )

    finally:
        connection.close()


# ==================================================
# TEACHER APPROVAL OF EXAMINATION MARKS
# ==================================================

@app.put("/api/teacher/submissions/{attempt_id}/review")
def review_student_submission(
    attempt_id: int,
    request: TeacherApprovalRequest,
    http_request: Request,
):
    user = get_current_user(http_request)
    connection = get_connection()

    try:
        owner_filter, parameters = get_owner_filter(
            user,
            "e.owner_user_id",
        )

        attempt = connection.execute(
            f"""
            SELECT
                ea.id,
                ea.obtained_marks,
                ea.evaluation_json,
                ea.teacher_status,
                ea.exam_id,
                e.total_marks
            FROM exam_attempts ea
            JOIN exams e ON e.id = ea.exam_id
            WHERE ea.id = ? {owner_filter}
            """,
            [attempt_id, *parameters],
        ).fetchone()

        if attempt is None:
            raise HTTPException(
                status_code=404,
                detail="Submission not found.",
            )

        if not attempt["evaluation_json"]:
            raise HTTPException(
                status_code=400,
                detail="Evaluate this submission before reviewing it.",
            )

        if attempt["teacher_status"] not in (
            "review_required",
            "pending",
        ):
            raise HTTPException(
                status_code=409,
                detail="This submission has already been reviewed.",
            )

        if request.action == "approve":
            final_marks = (
                request.final_marks
                if request.final_marks is not None
                else attempt["obtained_marks"]
            )

            if final_marks > attempt["total_marks"]:
                raise HTTPException(
                    status_code=400,
                    detail="Final marks cannot exceed total examination marks.",
                )

            status = "approved"

        else:
            final_marks = None
            status = "rejected"

        evaluation = json.loads(attempt["evaluation_json"])
        evaluation["teacher_feedback"] = request.feedback
        evaluation["teacher_approved"] = request.action == "approve"

        connection.execute(
            """
            UPDATE exam_attempts
            SET
                obtained_marks = ?,
                evaluation_json = ?,
                teacher_status = ?
            WHERE id = ?
            """,
            (
                final_marks if final_marks is not None else 0,
                json.dumps(evaluation, ensure_ascii=False),
                status,
                attempt_id,
            ),
        )

        connection.commit()

        return {
            "success": True,
            "message": f"Submission {status} successfully.",
            "attempt_id": attempt_id,
            "teacher_status": status,
            "final_marks": final_marks,
        }

    except HTTPException:
        raise

    except Exception as error:
        connection.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Could not review submission: {str(error)}",
        )

    finally:
        connection.close()


# ==================================================
# STUDENT PERFORMANCE ANALYTICS
# ==================================================

@app.get("/api/student/performance")
def get_student_performance(request: Request):
    user = get_current_user(request)
    connection = get_connection()

    try:
        student_name = (
            user.get("full_name") or ""
        ).strip()

        rows = connection.execute(
            """
            SELECT
                ea.id,
                ea.exam_id,
                ea.student_name,
                ea.obtained_marks,
                ea.teacher_status,
                ea.submitted_at,
                e.title,
                e.total_marks
            FROM exam_attempts ea
            JOIN exams e ON e.id = ea.exam_id
            WHERE ea.student_user_id = ?
            ORDER BY ea.submitted_at DESC
            """,
            (user["id"],),
        ).fetchall()

        submissions = [dict(row) for row in rows]

        approved = [
            item for item in submissions
            if item["teacher_status"] == "approved"
        ]

        total_attempts = len(submissions)
        approved_count = len(approved)

        total_obtained = sum(
            item["obtained_marks"] or 0
            for item in approved
        )

        total_possible = sum(
            item["total_marks"]
            for item in approved
        )

        average_percentage = (
            round((total_obtained / total_possible) * 100, 2)
            if total_possible > 0 else 0
        )

        highest_marks = (
            max(item["obtained_marks"] for item in approved)
            if approved else 0
        )

        lowest_marks = (
            min(item["obtained_marks"] for item in approved)
            if approved else 0
        )

        return {
            "success": True,
            "student_name": student_name,
            "total_attempts": total_attempts,
            "approved_results": approved_count,
            "pending_reviews": sum(
                1 for item in submissions
                if item["teacher_status"] in (
                    "pending",
                    "review_required",
                )
            ),
            "average_percentage": average_percentage,
            "highest_marks": highest_marks,
            "lowest_marks": lowest_marks,
            "results": submissions,
        }

    finally:
        connection.close()
