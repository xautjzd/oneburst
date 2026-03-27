"""Content generation routes with SSE streaming."""

from __future__ import annotations

import json

from fastapi import APIRouter, Depends
from sse_starlette.sse import EventSourceResponse

from app.application.generation_service import GenerationService
from app.domain.entities import (
    AnalysisStrength,
    ContentGoal,
    ContentVersion,
    GenerationRequest,
    LLMModel,
    Platform,
)
from app.presentation.dependencies import get_generation_service
from app.presentation.schemas import GenerationRequestSchema, GenerationStartResponse

router = APIRouter(prefix="/api/generate", tags=["generation"])


@router.post("", response_model=GenerationStartResponse)
async def start_generation(
    body: GenerationRequestSchema,
    service: GenerationService = Depends(get_generation_service),
):
    """Start content generation. Returns task_id for SSE streaming."""
    request = GenerationRequest(
        topic=body.topic,
        goal=ContentGoal(body.goal),
        platforms=[Platform(p) for p in body.platforms],
        audience=body.audience,
        selling_points=body.selling_points,
        llm_model=LLMModel(body.llm_model) if body.llm_model else None,
        reference_text=body.reference_text,
        analysis_strength=AnalysisStrength(body.analysis_strength),
    )

    # If reference text provided, pre-analyze it
    reference = None
    if request.reference_text:
        from app.presentation.dependencies import get_reference_service
        ref_service = get_reference_service()
        reference = await ref_service.analyze_text(
            request.reference_text, request.analysis_strength.value
        )

    task_id = service.create_task(request, reference=reference)

    # Determine model to use
    from app.infrastructure.llm.dispatcher import LLMDispatcher
    dispatcher = LLMDispatcher()
    model_used = request.llm_model or dispatcher.recommend(request)

    from app.application.generation_service import _get_versions_by_goal

    return GenerationStartResponse(
        task_id=task_id,
        platforms=[p.value for p in request.platforms],
        versions=[v.value for v in _get_versions_by_goal(request.goal)],
        model=model_used.value,
    )


@router.get("/stream/{task_id}")
async def stream_generation(
    task_id: str,
    service: GenerationService = Depends(get_generation_service),
):
    """SSE stream for generation results."""

    async def event_generator():
        async for event in service.generate_stream(task_id):
            yield {
                "event": event.event,
                "data": json.dumps(event.data, ensure_ascii=False),
            }

    return EventSourceResponse(event_generator())
