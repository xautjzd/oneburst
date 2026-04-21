"""History routes with persistent storage."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from app.domain.repositories import ABCHistoryRepository
from app.presentation.dependencies import get_history_repository_for_service

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("")
async def list_history(
    page: int = 1,
    size: int = 10,
    platform: str | None = None,
    search: str | None = None,
    repo: ABCHistoryRepository = Depends(get_history_repository_for_service),
):
    """List generation history with pagination."""
    result = await repo.list(
        page=page,
        size=size,
        platform=platform,
        search=search,
    )
    return {
        "items": [
            {
                "id": item.id,
                "topic": item.topic,
                "goal": item.goal,
                "platforms": item.platforms,
                "created_at": item.created_at,
            }
            for item in result.items
        ],
        "total": result.total,
        "page": result.page,
        "size": result.size,
    }


@router.get("/{record_id}")
async def get_history_detail(
    record_id: str,
    repo: ABCHistoryRepository = Depends(get_history_repository_for_service),
):
    """Get full history detail by ID."""
    detail = await repo.get_by_id(record_id)
    if not detail:
        raise HTTPException(status_code=404, detail="Record not found")
    return {
        "id": detail.id,
        "topic": detail.topic,
        "goal": detail.goal,
        "platforms": detail.platforms,
        "audience": detail.audience,
        "selling_points": detail.selling_points,
        "style": detail.style,
        "llm_model": detail.llm_model,
        "analysis_strength": detail.analysis_strength,
        "created_at": detail.created_at,
        "contents": [
            {
                "id": c.id,
                "platform": c.platform,
                "version": c.version,
                "title": c.title,
                "body": c.body,
                "tags": c.tags,
                "cta": c.cta,
                "model_used": c.model_used,
                "score": {
                    "total": c.score.total,
                    "grade": c.score.grade,
                    "dimensions": [
                        {
                            "name": d.name,
                            "label": d.label,
                            "weight": d.weight,
                            "score": d.score,
                            "suggestions": d.suggestions,
                        }
                        for d in c.score.dimensions
                    ],
                } if c.score else None,
            }
            for c in detail.contents
        ],
    }


@router.delete("/{record_id}")
async def delete_history(
    record_id: str,
    repo: ABCHistoryRepository = Depends(get_history_repository_for_service),
):
    """Delete a history record."""
    deleted = await repo.delete(record_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Record not found")
    return {"status": "ok"}
