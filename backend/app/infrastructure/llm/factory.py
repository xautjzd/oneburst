"""LLM Provider Factory with registry pattern.

Open/Closed: add new providers by registering, not modifying.
"""

from __future__ import annotations

from app.domain.entities import LLMModel
from app.domain.exceptions import LLMProviderError
from app.domain.interfaces import ABCLLMProvider
from app.infrastructure.llm.anthropic_provider import AnthropicProvider
from app.infrastructure.llm.deepseek_provider import DeepSeekProvider
from app.infrastructure.llm.glm_provider import GLMProvider
from app.infrastructure.llm.kimi_provider import KimiProvider
from app.infrastructure.llm.openai_provider import OpenAIProvider
from app.infrastructure.llm.qwen_provider import QwenProvider
from app.infrastructure.llm.config import get_config_store


class LLMProviderFactory:
    """Creates LLM provider instances from the registry.

    Usage:
        provider = LLMProviderFactory.create(LLMModel.CLAUDE)
        provider = LLMProviderFactory.create(LLMModel.GPT, api_key="sk-...")
    """

    _registry: dict[LLMModel, type[ABCLLMProvider]] = {
        LLMModel.GPT: OpenAIProvider,
        LLMModel.CLAUDE: AnthropicProvider,
        LLMModel.DEEPSEEK: DeepSeekProvider,
        LLMModel.QWEN: QwenProvider,
        LLMModel.KIMI: KimiProvider,
        LLMModel.GLM: GLMProvider,
    }

    @classmethod
    def register(cls, model: LLMModel, provider_cls: type[ABCLLMProvider]) -> None:
        """Register a new provider. Extends without modifying existing code."""
        cls._registry[model] = provider_cls

    @classmethod
    def create(
        cls,
        model: LLMModel,
        api_key: str = "",
        base_url: str = "",
        model_id: str = "",
    ) -> ABCLLMProvider:
        """Create a provider instance for the given model.
        
        Priority: explicit params > dynamic config > defaults
        """
        if model not in cls._registry:
            raise LLMProviderError(model.value, f"Unsupported model: {model.value}")
        
        config_store = get_config_store()
        dynamic_config = config_store.get_config(model)
        
        final_api_key = api_key or dynamic_config.api_key
        final_base_url = base_url or dynamic_config.base_url
        final_model_id = model_id or dynamic_config.model_id
        
        provider_cls = cls._registry[model]
        return provider_cls(
            api_key=final_api_key,
            base_url=final_base_url,
            model_id=final_model_id
        )

    @classmethod
    def get_available_models(cls) -> list[LLMModel]:
        """Return models that have API keys configured."""
        config_store = get_config_store()
        return [m for m in LLMModel if config_store.is_configured(m)]

    @classmethod
    def list_all(cls) -> list[LLMModel]:
        return list(cls._registry.keys())
