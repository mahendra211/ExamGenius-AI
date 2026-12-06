
import sqlite3
from pathlib import Path

DATABASE_PATH = Path(__file__).parent / "examgenius.db"


def get_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    connection = get_connection()

    # Store uploaded study materials
    connection.execute("""
        CREATE TABLE IF NOT EXISTS materials (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            original_filename TEXT NOT NULL,
            saved_filename TEXT NOT NULL UNIQUE,
            file_type TEXT NOT NULL,
            file_size INTEGER NOT NULL,
            page_count INTEGER,
            extracted_characters INTEGER NOT NULL,
            extracted_text TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'ready',
            uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Store generated examinations
    connection.execute("""
        CREATE TABLE IF NOT EXISTS exams (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            subject TEXT NOT NULL,
            topic TEXT,
            question_type TEXT,
            difficulty TEXT,
            total_marks INTEGER NOT NULL,
            question_count INTEGER NOT NULL,
            duration_minutes INTEGER NOT NULL,
            content TEXT NOT NULL,
            quality_report TEXT,
            status TEXT NOT NULL DEFAULT 'draft',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    # Store questions in the Question Bank
    connection.execute("""
        CREATE TABLE IF NOT EXISTS questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            question_text TEXT NOT NULL,
            subject TEXT NOT NULL,
            topic TEXT,
            question_type TEXT NOT NULL,
            difficulty TEXT DEFAULT 'Medium',
            marks INTEGER NOT NULL DEFAULT 1,
            answer TEXT,
            explanation TEXT,
            status TEXT NOT NULL DEFAULT 'draft',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Store multiple examination versions (Set A, Set B, Set C)
    connection.execute("""
        CREATE TABLE IF NOT EXISTS exam_sets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            exam_id INTEGER NOT NULL,
            set_name TEXT NOT NULL,
            content TEXT NOT NULL,
            quality_report TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE (exam_id, set_name)
        )
    """)
    # Store student examination submissions
    connection.execute("""
        CREATE TABLE IF NOT EXISTS exam_attempts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            exam_id INTEGER NOT NULL,
            student_name TEXT NOT NULL,
            answers_json TEXT NOT NULL,
            obtained_marks REAL DEFAULT 0,
            evaluation_json TEXT,
            teacher_status TEXT NOT NULL DEFAULT 'pending',
            submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (exam_id) REFERENCES exams(id)
        )
    """)

    connection.commit()
    connection.close()


if __name__ == "__main__":
    initialize_database()
    print("ExamGenius AI database initialized successfully!")
