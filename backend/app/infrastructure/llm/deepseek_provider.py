"""DeepSeek provider (OpenAI-compatible API)."""

from app.config import settings
from app.domain.entities import LLMModel
from app.infrastructure.llm.base_provider import BaseOpenAICompatibleProvider


class DeepSeekProvider(BaseOpenAICompatibleProvider):
    _model_enum = LLMModel.DEEPSEEK

    def __init__(
        self,
        api_key: str = "",
        base_url: str = "",
        model_id: str = "",
    ):
        super().__init__(
            api_key=api_key or settings.deepseek_api_key,
            base_url=base_url or settings.deepseek_base_url,
            model_id=model_id or settings.deepseek_model,
        )
