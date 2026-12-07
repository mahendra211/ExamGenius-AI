
import sqlite3
from pathlib import Path

DATABASE_PATH = Path(__file__).parent / "examgenius.db"


def get_connection():
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def add_column_if_missing(connection, table, column, definition):
    """Safely add a column to an existing SQLite table."""
    existing_columns = {
        row["name"]
        for row in connection.execute(
            f"PRAGMA table_info({table})"
        ).fetchall()
    }

    if column not in existing_columns:
        connection.execute(
            f"ALTER TABLE {table} ADD COLUMN {column} {definition}"
        )


def initialize_database():
    connection = get_connection()

    try:
        # Uploaded study materials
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
                uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                owner_user_id TEXT
            )
        """)

        # Generated examinations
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
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                owner_user_id TEXT
            )
        """)

        # Question bank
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
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                owner_user_id TEXT
            )
        """)

        # Examination versions
        connection.execute("""
            CREATE TABLE IF NOT EXISTS exam_sets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                exam_id INTEGER NOT NULL,
                set_name TEXT NOT NULL,
                content TEXT NOT NULL,
                quality_report TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE (exam_id, set_name),
                FOREIGN KEY (exam_id) REFERENCES exams(id)
            )
        """)

        # Student examination submissions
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
                student_user_id TEXT,
                FOREIGN KEY (exam_id) REFERENCES exams(id)
            )
        """)

        # Migrate existing databases without deleting records.
        add_column_if_missing(
            connection, "materials", "owner_user_id", "TEXT"
        )
        add_column_if_missing(
            connection, "exams", "owner_user_id", "TEXT"
        )
        add_column_if_missing(
            connection, "questions", "owner_user_id", "TEXT"
        )
        add_column_if_missing(
            connection, "exam_attempts", "student_user_id", "TEXT"
        )

        # Account-specific lookup indexes.
        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_materials_owner
            ON materials(owner_user_id)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_exams_owner
            ON exams(owner_user_id)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_questions_owner
            ON questions(owner_user_id)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_attempts_student
            ON exam_attempts(student_user_id)
        """)

        connection.execute("""
            CREATE INDEX IF NOT EXISTS idx_attempts_exam
            ON exam_attempts(exam_id)
        """)

        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


if __name__ == "__main__":
    initialize_database()
    print("ExamGenius AI database initialized successfully!")
