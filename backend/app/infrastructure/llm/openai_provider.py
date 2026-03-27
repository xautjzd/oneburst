"""OpenAI GPT provider (OpenAI-compatible API)."""

from app.config import settings
from app.domain.entities import LLMModel
from app.infrastructure.llm.base_provider import BaseOpenAICompatibleProvider


class OpenAIProvider(BaseOpenAICompatibleProvider):
    _model_enum = LLMModel.GPT

    def __init__(
        self,
        api_key: str = "",
        base_url: str = "",
        model_id: str = "",
    ):
        super().__init__(
            api_key=api_key or settings.openai_api_key,
            base_url=base_url or settings.openai_base_url,
            model_id=model_id or settings.openai_model,
        )
