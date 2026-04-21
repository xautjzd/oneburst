"""In-memory history repository for development/testing without Supabase."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from app.domain.repositories import (
    ABCHistoryRepository,
    ContentDetail,
    DimensionDetail,
    HistoryDetailItem,
    HistoryListItem,
    PaginatedResult,
    SaveContentCommand,
    SaveHistoryCommand,
    SaveScoreCommand,
    ScoreDetail,
)


class InMemoryHistoryRepository(ABCHistoryRepository):
    """In-memory implementation for development/testing.

    Same interface as SupabaseHistoryRepository - swap via DI.
    Note: For dev mode without auth, owner_id is ignored.
    """

    def __init__(self, owner_id: Optional[str] = None):
        self._records: dict[str, dict] = {}
        self._owner_id = owner_id

    async def save(self, command: SaveHistoryCommand) -> str:
        record_id = str(uuid.uuid4())
        created_at = datetime.utcnow().isoformat()

        contents = []
        for c in command.contents:
            score = None
            if c.score:
                dimensions = [
                    DimensionDetail(
                        name=d.name,
                        label=d.label,
                        weight=d.weight,
                        score=d.score,
                        suggestions=d.suggestions,
                    )
                    for d in c.score.dimensions
                ]
                score = ScoreDetail(
                    id=str(uuid.uuid4()),
                    total=c.score.total,
                    grade=c.score.grade,
                    dimensions=dimensions,
                )

            contents.append(
                ContentDetail(
                    id=str(uuid.uuid4()),
                    platform=c.platform,
                    version=c.version,
                    title=c.title,
                    body=c.body,
                    tags=c.tags,
                    cta=c.cta,
                    model_used=c.model_used,
                    score=score,
                )
            )

        self._records[record_id] = HistoryDetailItem(
            id=record_id,
            topic=command.topic,
            goal=command.goal,
            platforms=command.platforms,
            audience=command.audience,
            selling_points=command.selling_points,
            style=command.style,
            llm_model=command.llm_model,
            analysis_strength=command.analysis_strength,
            created_at=created_at,
            contents=contents,
        )

        return record_id

    async def get_by_id(self, record_id: str) -> Optional[HistoryDetailItem]:
        return self._records.get(record_id)

    async def list(
        self,
        page: int = 1,
        size: int = 10,
        platform: Optional[str] = None,
        search: Optional[str] = None,
    ) -> PaginatedResult:
        items = list(self._records.values())

        if platform:
            items = [r for r in items if platform in r.platforms]

        if search:
            items = [r for r in items if search.lower() in r.topic.lower()]

        items.sort(key=lambda r: r.created_at, reverse=True)

        total = len(items)
        start = (page - 1) * size
        end = start + size

        list_items = [
            HistoryListItem(
                id=r.id,
                topic=r.topic,
                goal=r.goal,
                platforms=r.platforms,
                created_at=r.created_at,
            )
            for r in items[start:end]
        ]

        return PaginatedResult(
            items=list_items,
            total=total,
            page=page,
            size=size,
        )

    async def delete(self, record_id: str) -> bool:
        if record_id in self._records:
            del self._records[record_id]
            return True
        return False
