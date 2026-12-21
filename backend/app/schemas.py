"""Pydantic schemas: request validation + response shapes.

Every model inherits CamelModel, so the JSON on the wire uses the exact same
camelCase field names the React frontend already expects (quizTitle,
totalMarks, ...) while the Python code stays snake_case.
"""
from datetime import datetime
from typing import Annotated, Literal, Optional, Union

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

Difficulty = Literal["Easy", "Medium", "Hard", "Expert", "Olympiad"]
Section = Literal["Warm-up", "Main Puzzle Section", "Brain Challenge", "Bonus Question"]
AgeGroup = Literal["Kids", "Middle School", "High School", "College", "Adults"]
PuzzleCategory = Literal[
    "Arithmetic", "Algebra", "Geometry", "Number Theory", "Logic", "Probability", "Statistics",
    "Brain Teasers", "Word Problems", "Pattern Recognition", "Sudoku Style", "Sequence Problems", "Mixed",
]
QuestionType = Literal["MCQs", "Fill in the Blank", "Short Answer", "Multi-step Problem", "Mixed"]
QuizTheme = Literal["Classic", "Modern", "Minimal", "Colorful", "Dark"]
TimeLimit = Literal["None", "10 min", "20 min", "30 min", "45 min", "60 min"]
PdfTemplate = Literal[
    "Minimal", "Modern Academic", "Colorful Worksheet", "School Examination",
    "Premium Workbook", "Classic School", "Kids Theme", "STEM & Olympiad",
]


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


# ---------------------------------------------------------------- visuals
class MagicSquareVisual(CamelModel):
    type: Literal["magic_square"]
    grid_size: int = Field(ge=3, le=5)
    numbers: list[Union[int, float, None]]


class PatternGridVisual(CamelModel):
    type: Literal["pattern_grid"]
    rows: int = Field(ge=2, le=6)
    columns: int = Field(ge=2, le=6)
    cells: list[Union[int, float, str, None]]


class GeometryVisual(CamelModel):
    type: Literal["geometry"]
    shape: Literal["triangle", "rectangle", "circle", "square"]
    angles: Optional[dict[str, float]] = None
    side_lengths: Optional[dict[str, float]] = None


Visual = Annotated[Union[MagicSquareVisual, PatternGridVisual, GeometryVisual], Field(discriminator="type")]


# ---------------------------------------------------------------- generation
class GenerationSettings(CamelModel):
    difficulty: Difficulty
    num_questions: Literal[5, 10, 15, 20, 25, 50]
    age_group: AgeGroup
    categories: list[PuzzleCategory] = Field(min_length=1)
    question_type: QuestionType
    time_limit: TimeLimit
    theme: QuizTheme
    language: str = Field(default="English", min_length=2, max_length=40)
    custom_instructions: Optional[str] = Field(default=None, max_length=1000)


class GenerateRequest(CamelModel):
    settings: GenerationSettings
    # The old frontend also sent ownerId. It is ignored: the owner always comes from the auth token.


class LlmQuestion(CamelModel):
    """A question exactly as the LLM must produce it (strict rules)."""

    question: str = Field(min_length=5)
    options: list[str] = Field(default_factory=list)
    answer: str = Field(min_length=1)
    solution: str = Field(min_length=5)
    hint: str = ""
    marks: float = Field(default=2, ge=1, le=20)
    difficulty: Difficulty
    estimated_time: str = "2 min"
    tags: list[str] = Field(default_factory=list)
    section: Section = "Main Puzzle Section"
    visual: Optional[Visual] = None


class LlmQuizPayload(CamelModel):
    quiz_title: str = Field(min_length=3)
    difficulty: Difficulty
    instructions: str = "Read each question carefully and show your work."
    fun_fact: str = "Zero is the only number that can't be represented in Roman numerals."
    questions: list[LlmQuestion] = Field(min_length=1)


# ---------------------------------------------------------------- quizzes
class QuizQuestion(CamelModel):
    """A question inside a saved quiz (relaxed: the teacher may have edited it)."""

    id: str = Field(min_length=1, max_length=64)
    question: str = Field(min_length=1, max_length=4000)
    options: list[str] = Field(default_factory=list, max_length=10)
    answer: str = Field(default="", max_length=2000)
    solution: str = Field(default="", max_length=6000)
    hint: str = Field(default="", max_length=1000)
    marks: float = Field(default=2, ge=0, le=100)
    difficulty: Difficulty
    estimated_time: str = Field(default="2 min", max_length=40)
    tags: list[str] = Field(default_factory=list, max_length=20)
    section: Section = "Main Puzzle Section"
    visual: Optional[Visual] = None


class QuizBody(CamelModel):
    quiz_title: str = Field(min_length=1, max_length=200)
    instructions: str = Field(default="", max_length=3000)
    fun_fact: Optional[str] = Field(default=None, max_length=1000)
    difficulty: Difficulty
    settings: GenerationSettings
    questions: list[QuizQuestion] = Field(min_length=1, max_length=100)
    estimated_total_time: str = Field(default="30 min", max_length=40)
    seed: str = Field(default="", max_length=64)
    pdf_template: PdfTemplate = "Modern Academic"
    institution_name: Optional[str] = Field(default=None, max_length=150)


class QuizCreate(QuizBody):
    id: Optional[str] = Field(default=None, min_length=1, max_length=64)


class QuizOut(QuizBody):
    id: str
    total_marks: float
    created_at: datetime
    updated_at: datetime
    owner_id: str


class QuizEnvelope(CamelModel):
    quiz: QuizOut


class QuizListEnvelope(CamelModel):
    quizzes: list[QuizOut]
    total: int


# ---------------------------------------------------------------- users
class UserOut(CamelModel):
    id: str
    clerk_id: str
    email: Optional[str] = None
    name: Optional[str] = None
    institution: Optional[str] = None
    preferred_difficulty: Difficulty
    default_pdf_template: PdfTemplate
    theme: QuizTheme
    role: Literal["USER", "ADMIN"]


class UserUpdate(CamelModel):
    name: Optional[str] = Field(default=None, max_length=100)
    institution: Optional[str] = Field(default=None, max_length=150)
    preferred_difficulty: Optional[Difficulty] = None
    default_pdf_template: Optional[PdfTemplate] = None
    theme: Optional[QuizTheme] = None


# ---------------------------------------------------------------- sharing + student attempts
class ShareOut(CamelModel):
    share_code: str
    active: bool


class ShareEnvelope(CamelModel):
    share: Optional[ShareOut] = None


class StudentQuestion(CamelModel):
    """A question as a STUDENT sees it: no answer and no solution."""

    id: str
    question: str
    options: list[str] = Field(default_factory=list)
    hint: str = ""
    marks: float
    difficulty: Difficulty
    estimated_time: str = ""
    section: Section
    visual: Optional[Visual] = None


class SharedQuizOut(CamelModel):
    quiz_title: str
    instructions: str
    difficulty: Difficulty
    total_marks: float
    estimated_total_time: str
    time_limit_minutes: Optional[int] = None
    questions: list[StudentQuestion]


class SharedQuizEnvelope(CamelModel):
    quiz: SharedQuizOut


class AnswerIn(CamelModel):
    question_id: str = Field(min_length=1, max_length=64)
    answer: str = Field(default="", max_length=500)


class AttemptCreate(CamelModel):
    student_name: str = Field(min_length=1, max_length=80)
    answers: list[AnswerIn] = Field(max_length=100)
    time_taken_seconds: Optional[int] = Field(default=None, ge=0, le=86400)


class QuestionResult(CamelModel):
    question_id: str
    question: str
    student_answer: str
    correct_answer: str
    solution: str
    answered: bool
    correct: bool
    marks: float
    marks_awarded: float


class AttemptSummary(CamelModel):
    id: str
    quiz_id: str
    quiz_title: str
    student_name: str
    score: float
    total_marks: float
    percentage: float
    grade: str
    correct_count: int
    question_count: int
    time_taken_seconds: Optional[int] = None
    submitted_at: datetime


class AttemptDetail(AttemptSummary):
    results: list[QuestionResult]


class AttemptEnvelope(CamelModel):
    attempt: AttemptDetail


class AttemptStats(CamelModel):
    count: int
    average_percentage: float
    highest_percentage: float
    lowest_percentage: float
    pass_rate: float  # % of attempts scoring >= 50


class AttemptListEnvelope(CamelModel):
    attempts: list[AttemptSummary]
    stats: AttemptStats


class MyAttemptsEnvelope(CamelModel):
    attempts: list[AttemptSummary]
