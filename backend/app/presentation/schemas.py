"""Pydantic schemas for API request/response validation."""

from __future__ import annotations

from pydantic import BaseModel, Field
from typing import Optional


class GenerationRequestSchema(BaseModel):
    topic: str = Field(..., min_length=1, max_length=200)
    goal: str = Field(..., pattern="^(growth|branding|conversion|traffic|engagement)$")
    platforms: list[str] = Field(..., min_length=1)
    audience: str = ""
    selling_points: list[str] = Field(default_factory=list, max_length=5)
    llm_model: Optional[str] = None
    reference_text: Optional[str] = None
    analysis_strength: str = "medium"


class GenerationStartResponse(BaseModel):
    task_id: str
    platforms: list[str]
    versions: list[str]
    model: str


class ReferenceAnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=10, max_length=10000)
    strength: str = Field(default="medium", pattern="^(low|medium|high)$")


class ViralStructureCardSchema(BaseModel):
    title_structure: str = ""
    opening_hook: str = ""
    content_rhythm: str = ""
    emotion_curve: str = ""
    cta_pattern: str = ""
    tag_strategy: str = ""
    platform_tone: str = ""
    summary: str = ""


class ScoreDimensionSchema(BaseModel):
    name: str
    label: str
    weight: float
    score: int
    suggestions: list[str] = []


class QualityScoreSchema(BaseModel):
    total: int
    grade: str
    dimensions: list[ScoreDimensionSchema]


class ContentSchema(BaseModel):
    title: str
    body: str
    tags: list[str]
    cta: str
    model_used: Optional[str] = None


class ModelInfoSchema(BaseModel):
    id: str
    display_name: str
    provider: str
    recommended_for: str
    advantage: str
    available: bool
