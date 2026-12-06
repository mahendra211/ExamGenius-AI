
import re
from difflib import SequenceMatcher


# --------------------------------------------------
# TEXT NORMALIZATION
# --------------------------------------------------

def normalize_text(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


# --------------------------------------------------
# EXTRACT QUESTION SECTION
# --------------------------------------------------

def extract_question_section(content: str) -> str:
    patterns = [
        r"^\s*#{1,6}\s*SECTION\s+B\s*:\s*ANSWER\s+KEY",
        r"^\s*#{1,6}\s*ANSWER\s+KEY",
        r"^\s*#{1,6}\s*SUGGESTED\s+ANSWERS",
        r"^\s*#{1,6}\s*SECTION\s+C\s*:\s*EXAMINATION\s+SUMMARY",
        r"^\s*#{1,6}\s*EXAMINATION\s+SUMMARY",
    ]

    end_position = len(content)

    for pattern in patterns:
        match = re.search(
            pattern,
            content,
            re.IGNORECASE | re.MULTILINE,
        )

        if match:
            end_position = min(end_position, match.start())

    return content[:end_position]


# --------------------------------------------------
# QUESTION HEADER
# --------------------------------------------------

QUESTION_HEADER = re.compile(
    r"^\s*#{0,6}\s*"
    r"(?:\*\*)?"
    r"(?:Question|Q)\s+(\d+)"
    r"\s*:?\s*"
    r"(?:\*\*)?"
    r"\s*(.*?)\s*$",
    re.IGNORECASE,
)


# --------------------------------------------------
# EXTRACT QUESTION BLOCKS
# --------------------------------------------------

def extract_question_blocks(content: str) -> list:
    question_section = extract_question_section(content)

    blocks = []
    current_block = None

    for line in question_section.splitlines():
        match = QUESTION_HEADER.match(line)

        if match:
            if current_block is not None:
                blocks.append(current_block)

            current_block = {
                "number": int(match.group(1)),
                "lines": [],
            }

            inline_text = match.group(2).strip()

            if inline_text:
                current_block["lines"].append(inline_text)

        elif current_block is not None:
            current_block["lines"].append(line)

    if current_block is not None:
        blocks.append(current_block)

    return blocks


# --------------------------------------------------
# EXTRACT QUESTION TEXT
# --------------------------------------------------

def extract_question_text(block: dict) -> str:
    cleaned_lines = []
    inside_answer = False

    for raw_line in block["lines"]:
        line = raw_line.strip()

        if not line:
            continue

        if re.match(
            r"^\s*(?:\*\*)?"
            r"(?:Answer|Answer Points|Solution|Correct Answer)"
            r"(?:\*\*)?\s*:",
            line,
            re.IGNORECASE,
        ):
            inside_answer = True
            continue

        if inside_answer:
            continue

        if re.match(
            r"^\s*(?:\*\*)?Marks(?:\*\*)?\s*:",
            line,
            re.IGNORECASE,
        ):
            continue

        if re.match(
            r"^\s*(?:\*\*)?Question\s+Type(?:\*\*)?\s*:",
            line,
            re.IGNORECASE,
        ):
            continue

        if re.match(
            r"^\s*(?:\*\*)?Instructions(?:\*\*)?\s*:",
            line,
            re.IGNORECASE,
        ):
            continue

        line = re.sub(r"^#{1,6}\s*", "", line)
        line = line.replace("**", "").strip()

        if line:
            cleaned_lines.append(line)

    return re.sub(
        r"\s+",
        " ",
        " ".join(cleaned_lines),
    ).strip()


# --------------------------------------------------
# EXTRACT QUESTIONS
# --------------------------------------------------

def extract_questions(content: str) -> list:
    questions = []

    for block in extract_question_blocks(content):
        question_text = extract_question_text(block)

        if len(question_text) >= 10:
            questions.append({
                "number": block["number"],
                "text": question_text,
            })

    return questions


# --------------------------------------------------
# EXTRACT MARKS FOR ONE QUESTION
# --------------------------------------------------

def extract_marks_from_block(block: dict):
    lines = block["lines"]

    # Normalize Markdown bold formatting.
    normalized_lines = [
        line.replace("**", "").replace("__", "").strip()
        for line in lines
    ]

    # Format: Marks: 4
    # Also supports: Marks: 4 marks
    for line in normalized_lines:
        match = re.match(
            r"^Marks\s*:\s*(\d+)\s*(?:marks?|pts?)?\s*$",
            line,
            re.IGNORECASE,
        )

        if match:
            return int(match.group(1))

    # Format: (4 marks), [4 marks], 4 pts
    for line in normalized_lines:
        match = re.search(
            r"[\(\[]?\s*(\d+)\s*(?:marks?|pts?)\s*[\)\]]?",
            line,
            re.IGNORECASE,
        )

        if match:
            return int(match.group(1))

    return None


# --------------------------------------------------
# EXTRACT QUESTION MARKS
# --------------------------------------------------

def extract_question_marks(content: str) -> list:
    blocks = extract_question_blocks(content)

    marks = []

    for block in blocks:
        mark = extract_marks_from_block(block)

        if mark is not None:
            marks.append(mark)

    return marks


# --------------------------------------------------
# DETECT DUPLICATE QUESTIONS
# --------------------------------------------------

def detect_duplicate_questions(questions: list) -> list:
    duplicates = []

    for i in range(len(questions)):
        first = normalize_text(questions[i]["text"])

        for j in range(i + 1, len(questions)):
            second = normalize_text(questions[j]["text"])

            if not first or not second:
                continue

            similarity = SequenceMatcher(
                None,
                first,
                second,
            ).ratio()

            if similarity >= 0.85:
                duplicates.append({
                    "question_1": questions[i]["number"],
                    "question_2": questions[j]["number"],
                    "similarity": round(similarity * 100, 2),
                })

    return duplicates


# --------------------------------------------------
# EXAMINATION QUALITY VALIDATION
# --------------------------------------------------

def validate_exam_content(
    content: str,
    expected_questions: int | None = None,
    expected_total_marks: int | None = None,
) -> dict:

    issues = []
    checks = []

    if not content or not content.strip():
        return {
            "success": False,
            "quality_score": 0,
            "status": "failed",
            "total_checks": 0,
            "passed_checks": 0,
            "failed_checks": 0,
            "issues": ["Examination content is empty."],
            "checks": [],
            "duplicates": [],
            "statistics": {},
        }

    blocks = extract_question_blocks(content)
    questions = extract_questions(content)

    question_marks = [
        extract_marks_from_block(block)
        for block in blocks
    ]

    detected_marks = [
        mark for mark in question_marks
        if mark is not None
    ]

    # QUESTION COUNT

    question_count_passed = (
        len(questions) == expected_questions
        if expected_questions is not None
        else len(questions) > 0
    )

    checks.append({
        "name": "Question Count",
        "passed": question_count_passed,
        "expected": expected_questions,
        "actual": len(questions),
    })

    if not question_count_passed:
        issues.append(
            f"Expected {expected_questions} questions, "
            f"but detected {len(questions)}."
            if expected_questions is not None
            else "Could not reliably detect questions."
        )

    # MARKS ALLOCATION

    marks_complete = (
        len(questions) > 0
        and len(blocks) == len(questions)
        and len(question_marks) == len(blocks)
        and all(
            mark is not None and mark > 0
            for mark in question_marks
        )
    )

    calculated_marks = sum(detected_marks)

    checks.append({
        "name": "Marks Allocation",
        "passed": marks_complete,
        "question_marks": question_marks,
        "detected_marks_count": len(detected_marks),
        "detected_questions": len(questions),
    })

    if not marks_complete:
        issues.append(
            "Every question must have an explicit positive mark value."
        )

    # TOTAL MARKS

    if expected_total_marks is not None:
        total_marks_passed = (
            marks_complete
            and calculated_marks == expected_total_marks
        )

        checks.append({
            "name": "Total Marks",
            "passed": total_marks_passed,
            "expected": expected_total_marks,
            "actual": calculated_marks,
        })

        if marks_complete and not total_marks_passed:
            issues.append(
                f"Expected {expected_total_marks} total marks, "
                f"but detected {calculated_marks}."
            )

    # ANSWER KEY

    answer_key_found = bool(
        re.search(
            r"ANSWER\s+KEY|SUGGESTED\s+ANSWERS",
            content,
            re.IGNORECASE,
        )
    )

    checks.append({
        "name": "Answer Key",
        "passed": answer_key_found,
    })

    if not answer_key_found:
        issues.append("Answer key section is missing.")

    # DUPLICATE QUESTIONS

    duplicates = detect_duplicate_questions(questions)

    duplicate_passed = len(duplicates) == 0

    checks.append({
        "name": "Duplicate Questions",
        "passed": duplicate_passed,
        "duplicates_found": len(duplicates),
    })

    if duplicates:
        issues.append(
            f"Detected {len(duplicates)} potentially duplicate "
            "or highly similar questions."
        )

    # EXAMINATION STRUCTURE

    structure_found = bool(
        re.search(
            r"EXAMINATION\s+QUESTION\s+PAPER",
            content,
            re.IGNORECASE,
        )
    )

    checks.append({
        "name": "Examination Structure",
        "passed": structure_found,
    })

    if not structure_found:
        issues.append("Standard examination heading is missing.")

    # QUESTION NUMBERING

    question_numbers = [
        block["number"]
        for block in blocks
    ]

    numbering_valid = (
        len(question_numbers) == len(set(question_numbers))
        and question_numbers == list(
            range(1, len(question_numbers) + 1)
        )
    )

    checks.append({
        "name": "Question Numbering",
        "passed": numbering_valid,
        "detected_numbers": question_numbers,
    })

    if not numbering_valid:
        issues.append(
            "Question numbering contains missing or repeated numbers."
        )

    # QUALITY SCORE

    total_checks = len(checks)

    passed_checks = sum(
        1 for check in checks
        if check["passed"]
    )

    quality_score = round(
        (passed_checks / total_checks) * 100
    ) if total_checks else 0

    if quality_score >= 90:
        status = "excellent"
    elif quality_score >= 70:
        status = "needs_review"
    else:
        status = "poor"

    return {
        "success": True,
        "quality_score": quality_score,
        "status": status,
        "total_checks": total_checks,
        "passed_checks": passed_checks,
        "failed_checks": total_checks - passed_checks,
        "issues": issues,
        "checks": checks,
        "duplicates": duplicates,
        "statistics": {
            "detected_questions": len(questions),
            "detected_question_marks": len(detected_marks),
            "calculated_total_marks": calculated_marks,
            "answer_key_found": answer_key_found,
        },
    }
