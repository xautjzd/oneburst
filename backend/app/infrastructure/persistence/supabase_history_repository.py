"""Supabase implementation of history repository."""

from __future__ import annotations

import json
import logging
import sys
from typing import Optional

from supabase import Client

from app.domain.repositories import (
    ABCHistoryRepository,
    ContentDetail,
    DimensionDetail,
    HistoryDetailItem,
    HistoryListItem,
    PaginatedResult,
    SaveContentCommand,
    SaveDimensionCommand,
    SaveHistoryCommand,
    SaveScoreCommand,
    ScoreDetail,
)

logger = logging.getLogger(__name__)


class SupabaseHistoryRepository(ABCHistoryRepository):
    """Supabase-backed history repository.

    Dependencies Inversion: depends on abstract Client interface,
    can be swapped for testing or other backends.
    Supports user isolation via owner_id.
    """

    def __init__(self, client: Client, owner_id: Optional[str] = None):
        self._client = client
        self._owner_id = owner_id

    async def save(self, command: SaveHistoryCommand) -> str:
        contents_list = []
        for c in command.contents:
            content_item: dict = {
                "platform": c.platform,
                "version": c.version,
                "title": c.title,
                "body": c.body,
                "tags": c.tags if c.tags else [],
                "cta": c.cta,
                "model_used": c.model_used,
            }
            if c.score:
                content_item["score"] = {
                    "total": c.score.total,
                    "grade": c.score.grade,
                    "dimensions": [
                        {
                            "name": d.name,
                            "label": d.label,
                            "weight": d.weight,
                            "score": d.score,
                            "suggestions": d.suggestions if d.suggestions else [],
                        }
                        for d in c.score.dimensions
                    ],
                }
            contents_list.append(content_item)

        record_data = {
            "topic": command.topic,
            "goal": command.goal,
            "platforms": command.platforms,
            "audience": command.audience,
            "selling_points": command.selling_points or [],
            "style": command.style,
            "llm_model": command.llm_model,
            "reference_text": command.reference_text,
            "analysis_strength": command.analysis_strength,
        }
        
        if self._owner_id:
            record_data["owner_id"] = self._owner_id
        
        record_resp = self._client.table("generation_records").insert(
            record_data
        ).execute()

        record_id = record_resp.data[0]["id"]

        for c in command.contents:
            content_resp = self._client.table("generation_contents").insert({
                "record_id": record_id,
                "platform": c.platform,
                "version": c.version,
                "title": c.title,
                "body": c.body,
                "tags": c.tags or [],
                "cta": c.cta,
                "model_used": c.model_used,
            }).execute()

            content_id = content_resp.data[0]["id"]

            if c.score:
                score_resp = self._client.table("quality_scores").insert({
                    "content_id": content_id,
                    "total": c.score.total,
                    "grade": c.score.grade,
                }).execute()

                score_id = score_resp.data[0]["id"]

                for d in c.score.dimensions:
                    self._client.table("score_dimensions").insert({
                        "score_id": score_id,
                        "name": d.name,
                        "label": d.label,
                        "weight": d.weight,
                        "score": d.score,
                        "suggestions": d.suggestions or [],
                    }).execute()

        logger.info(f"Saved generation record: {record_id}")
        return record_id

    async def get_by_id(self, record_id: str) -> Optional[HistoryDetailItem]:
        try:
            query = self._client.table("generation_records").select("*").eq("id", record_id)
            
            if self._owner_id:
                query = query.eq("owner_id", self._owner_id)
            
            result = query.execute()

            if not result.data:
                return None

            raw = result.data[0]
            return self._parse_detail(raw)
        except Exception as e:
            logger.error(f"Error in get_by_id: {e}")
            return None

    async def list(
        self,
        page: int = 1,
        size: int = 10,
        platform: Optional[str] = None,
        search: Optional[str] = None,
    ) -> PaginatedResult:
        query = self._client.table("generation_records").select(
            "id, topic, goal, platforms, created_at"
        )

        if self._owner_id:
            query = query.eq("owner_id", self._owner_id)

        if search:
            query = query.ilike("topic", f"%{search}%")

        offset = (page - 1) * size
        query = query.order("created_at", desc=True).range(offset, offset + size - 1)

        result = query.execute()
        items = []

        for row in result.data:
            platforms = row.get("platforms", [])
            if platform and platform not in platforms:
                continue

            items.append(
                HistoryListItem(
                    id=row["id"],
                    topic=row["topic"],
                    goal=row["goal"],
                    platforms=platforms,
                    created_at=row["created_at"],
                )
            )

        count_query = self._client.table("generation_records").select("id", count="exact")
        if search:
            count_query = count_query.ilike("topic", f"%{search}%")
        count_result = count_query.execute()

        return PaginatedResult(
            items=items,
            total=count_result.count or 0,
            page=page,
            size=size,
        )

    async def delete(self, record_id: str) -> bool:
        query = self._client.table("generation_records").delete().eq("id", record_id)
        
        if self._owner_id:
            query = query.eq("owner_id", self._owner_id)
        
        result = query.execute()
        return len(result.data) > 0

    def _parse_detail(self, raw: dict) -> HistoryDetailItem:
        contents = []
        for c in raw.get("contents", []):
            score = None
            if c.get("score"):
                score_raw = c["score"]
                dimensions = [
                    DimensionDetail(
                        name=d["name"],
                        label=d["label"],
                        weight=d["weight"],
                        score=d["score"],
                        suggestions=d.get("suggestions", []),
                    )
                    for d in score_raw.get("dimensions", [])
                ]
                score = ScoreDetail(
                    id=score_raw.get("id", ""),
                    total=score_raw.get("total", 0),
                    grade=score_raw.get("grade", "C"),
                    dimensions=dimensions,
                )

            contents.append(
                ContentDetail(
                    id=c.get("id", ""),
                    platform=c.get("platform", ""),
                    version=c.get("version", ""),
                    title=c.get("title", ""),
                    body=c.get("body", ""),
                    tags=c.get("tags", []),
                    cta=c.get("cta", ""),
                    model_used=c.get("model_used"),
                    score=score,
                )
            )

        return HistoryDetailItem(
            id=raw.get("id", ""),
            topic=raw.get("topic", ""),
            goal=raw.get("goal", ""),
            platforms=raw.get("platforms", []),
            audience=raw.get("audience", ""),
            selling_points=raw.get("selling_points", []),
            style=raw.get("style"),
            llm_model=raw.get("llm_model"),
            analysis_strength=raw.get("analysis_strength", "medium"),
            created_at=raw.get("created_at", ""),
            contents=contents,
        )
