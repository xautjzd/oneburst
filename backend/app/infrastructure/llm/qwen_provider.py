"""Qwen provider via Alibaba DashScope (OpenAI-compatible API)."""

from app.config import settings
from app.domain.entities import LLMModel
from app.infrastructure.llm.base_provider import BaseOpenAICompatibleProvider


class QwenProvider(BaseOpenAICompatibleProvider):
    _model_enum = LLMModel.QWEN

    def __init__(
        self,
        api_key: str = "",
        base_url: str = "",
        model_id: str = "",
    ):
        super().__init__(
            api_key=api_key or settings.qwen_api_key,
            base_url=base_url or settings.qwen_base_url,
            model_id=model_id or settings.qwen_model,
        )
