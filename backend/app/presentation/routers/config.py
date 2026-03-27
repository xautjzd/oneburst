"""LLM configuration management routes."""

from __future__ import annotations

from pydantic import BaseModel, Field
from fastapi import APIRouter

from app.domain.entities import LLMModel
from app.infrastructure.llm.config import get_config_store

router = APIRouter(prefix="/api/config", tags=["config"])


class LLMConfigUpdateRequest(BaseModel):
    model: str = Field(..., pattern="^(gpt|claude|deepseek|qwen|kimi|glm)$")
    api_key: str = ""
    base_url: str = ""
    model_id: str = ""


class LLMConfigResponse(BaseModel):
    model: str
    api_key_set: bool
    base_url: str
    model_id: str


@router.get("/llm", response_model=list[LLMConfigResponse])
async def get_llm_configs():
    """Get all LLM configurations (without exposing API keys)."""
    store = get_config_store()
    result = []
    for model in LLMModel:
        config = store.get_config(model)
        result.append(LLMConfigResponse(
            model=model.value,
            api_key_set=bool(config.api_key),
            base_url=config.base_url,
            model_id=config.model_id,
        ))
    return result


@router.post("/llm")
async def update_llm_config(req: LLMConfigUpdateRequest):
    """Update LLM configuration at runtime."""
    try:
        model = LLMModel(req.model)
    except ValueError:
        return {"success": False, "error": f"Invalid model: {req.model}"}
    
    store = get_config_store()
    store.update_config(
        model=model,
        api_key=req.api_key,
        base_url=req.base_url,
        model_id=req.model_id,
    )
    return {"success": True}


@router.delete("/llm/{model}")
async def reset_llm_config(model: str):
    """Reset LLM config to default (environment)."""
    try:
        model_enum = LLMModel(model)
    except ValueError:
        return {"success": False, "error": f"Invalid model: {model}"}
    
    store = get_config_store()
    store.reset_to_default(model_enum)
    return {"success": True}
