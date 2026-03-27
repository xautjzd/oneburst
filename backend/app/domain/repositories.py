"""History repository interface.

ISP: Focused interface for history persistence operations.
DIP: Application layer depends on abstraction, not concrete implementation.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Optional


@dataclass
class HistoryListItem:
    """Lightweight history item for list view."""
    id: str
    topic: str
    goal: str
    platforms: list[str]
    created_at: str


@dataclass
class HistoryDetailItem:
    """Full history detail with all contents and scores."""
    id: str
    topic: str
    goal: str
    platforms: list[str]
    audience: str
    selling_points: list[str]
    style: Optional[str]
    llm_model: Optional[str]
    analysis_strength: str
    created_at: str
    contents: list[ContentDetail]


@dataclass
class ContentDetail:
    id: str
    platform: str
    version: str
    title: str
    body: str
    tags: list[str]
    cta: str
    model_used: Optional[str]
    score: Optional[ScoreDetail]


@dataclass
class ScoreDetail:
    id: str
    total: int
    grade: str
    dimensions: list[DimensionDetail]


@dataclass
class DimensionDetail:
    name: str
    label: str
    weight: float
    score: int
    suggestions: list[str]


@dataclass
class SaveHistoryCommand:
    """Command to save a generation history."""
    topic: str
    goal: str
    platforms: list[str]
    audience: str
    selling_points: list[str]
    style: Optional[str]
    llm_model: Optional[str]
    reference_text: Optional[str]
    analysis_strength: str
    contents: list[SaveContentCommand]


@dataclass
class SaveContentCommand:
    """Command to save a single generated content."""
    platform: str
    version: str
    title: str
    body: str
    tags: list[str]
    cta: str
    model_used: Optional[str]
    score: Optional[SaveScoreCommand]


@dataclass
class SaveScoreCommand:
    total: int
    grade: str
    dimensions: list[SaveDimensionCommand]


@dataclass
class SaveDimensionCommand:
    name: str
    label: str
    weight: float
    score: int
    suggestions: list[str]


@dataclass
class PaginatedResult:
    items: list[HistoryListItem]
    total: int
    page: int
    size: int


class ABCHistoryRepository(ABC):
    """Abstract repository for history persistence.

    Single Responsibility: only history storage operations.
    Open/Closed: new storage backends extend, don't modify.
    """

    @abstractmethod
    async def save(self, command: SaveHistoryCommand) -> str:
        """Save a generation record and return its ID."""

    @abstractmethod
    async def get_by_id(self, record_id: str) -> Optional[HistoryDetailItem]:
        """Get full history detail by ID."""

    @abstractmethod
    async def list(
        self,
        page: int = 1,
        size: int = 10,
        platform: Optional[str] = None,
        search: Optional[str] = None,
    ) -> PaginatedResult:
        """List history with pagination and filtering."""

    @abstractmethod
    async def delete(self, record_id: str) -> bool:
        """Delete a history record by ID."""
