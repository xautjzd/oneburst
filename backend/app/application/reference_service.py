"""Reference analysis service."""

from __future__ import annotations

from app.domain.entities import ViralStructureCard
from app.domain.interfaces import ABCReferenceAnalyzer


class ReferenceService:
    """Orchestrates reference content analysis."""

    def __init__(self, analyzer: ABCReferenceAnalyzer):
        self._analyzer = analyzer

    async def analyze_text(
        self, text: str, strength: str = "medium"
    ) -> ViralStructureCard:
        return await self._analyzer.analyze(text, strength)
