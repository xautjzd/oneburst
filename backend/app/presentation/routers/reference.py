"""Reference analysis routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.application.reference_service import ReferenceService
from app.presentation.dependencies import get_reference_service
from app.presentation.schemas import ReferenceAnalyzeRequest, ViralStructureCardSchema

router = APIRouter(prefix="/api/reference", tags=["reference"])


@router.post("/analyze", response_model=ViralStructureCardSchema)
async def analyze_reference(
    body: ReferenceAnalyzeRequest,
    service: ReferenceService = Depends(get_reference_service),
):
    """Analyze pasted reference content to extract viral structure."""
    card = await service.analyze_text(body.text, body.strength)
    return ViralStructureCardSchema(
        title_structure=card.title_structure,
        opening_hook=card.opening_hook,
        content_rhythm=card.content_rhythm,
        emotion_curve=card.emotion_curve,
        cta_pattern=card.cta_pattern,
        tag_strategy=card.tag_strategy,
        platform_tone=card.platform_tone,
        summary=card.summary,
    )
