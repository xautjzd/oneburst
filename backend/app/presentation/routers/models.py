"""LLM model management routes."""

from __future__ import annotations

from fastapi import APIRouter

from app.domain.entities import LLM_MODEL_INFO, LLMModel
from app.infrastructure.llm.factory import LLMProviderFactory
from app.presentation.schemas import ModelInfoSchema

router = APIRouter(prefix="/api/models", tags=["models"])


@router.get("", response_model=list[ModelInfoSchema])
async def list_models():
    """List all supported LLM models with availability status."""
    available = LLMProviderFactory.get_available_models()
    result = []
    for model_enum in LLMModel:
        info = LLM_MODEL_INFO.get(model_enum)
        if info:
            result.append(ModelInfoSchema(
                id=model_enum.value,
                display_name=info.display_name,
                provider=info.provider,
                recommended_for=info.recommended_for,
                advantage=info.advantage,
                available=model_enum in available,
            ))
    return result
