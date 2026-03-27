"""LLM Dispatcher with intelligent recommendation and fallback chain.

Routes requests to the best provider, with automatic fallback on failure.
"""

from __future__ import annotations

import logging
from typing import AsyncIterator, Optional

from app.domain.entities import (
    ContentGoal,
    ContentVersion,
    GenerationRequest,
    LLMModel,
    LLMRequest,
    LLMResponse,
    Platform,
)
from app.domain.exceptions import AllProvidersFailedError, LLMProviderError
from app.domain.interfaces import ABCLLMDispatcher
from app.infrastructure.llm.factory import LLMProviderFactory

logger = logging.getLogger(__name__)

# Fallback chain priority (most reliable / cost-effective last)
DEFAULT_FALLBACK_CHAIN = [
    LLMModel.DEEPSEEK,
    LLMModel.QWEN,
    LLMModel.GLM,
    LLMModel.CLAUDE,
    LLMModel.GPT,
    LLMModel.KIMI,
]


class LLMDispatcher(ABCLLMDispatcher):
    """Routes LLM requests with smart recommendation and fallback."""

    def __init__(self, factory: LLMProviderFactory | None = None):
        self._factory = factory or LLMProviderFactory

    def recommend(self, request: GenerationRequest) -> LLMModel:
        """Recommend optimal model based on request characteristics."""
        available = self._factory.get_available_models()
        if not available:
            raise AllProvidersFailedError([
                LLMProviderError("all", "No API keys configured")
            ])

        # Goal-based recommendations
        if request.goal == ContentGoal.CONVERSION:
            if LLMModel.QWEN in available:
                return LLMModel.QWEN
        elif request.goal == ContentGoal.GROWTH:
            if LLMModel.CLAUDE in available:
                return LLMModel.CLAUDE

        # Reference analysis benefits from long context
        if request.reference_text and len(request.reference_text) > 1000:
            if LLMModel.KIMI in available:
                return LLMModel.KIMI

        # Default: first available in priority order
        for model in [LLMModel.DEEPSEEK, LLMModel.CLAUDE, LLMModel.QWEN,
                       LLMModel.GPT, LLMModel.GLM, LLMModel.KIMI]:
            if model in available:
                return model

        return available[0]

    def _get_fallback_chain(
        self, preferred: Optional[LLMModel] = None
    ) -> list[LLMModel]:
        """Build fallback chain starting with preferred model."""
        available = self._factory.get_available_models()
        if not available:
            return []

        chain = []
        if preferred and preferred in available:
            chain.append(preferred)

        for model in DEFAULT_FALLBACK_CHAIN:
            if model in available and model not in chain:
                chain.append(model)

        return chain

    async def dispatch(
        self,
        request: LLMRequest,
        preferred_model: Optional[LLMModel] = None,
    ) -> LLMResponse:
        """Dispatch with retry + fallback."""
        chain = self._get_fallback_chain(preferred_model)
        if not chain:
            raise AllProvidersFailedError([
                LLMProviderError("all", "No providers available")
            ])

        errors: list[LLMProviderError] = []
        for model in chain:
            provider = self._factory.create(model)
            try:
                return await provider.generate(request)
            except LLMProviderError as e:
                logger.warning(f"Provider {model.value} failed: {e}, trying next...")
                errors.append(e)
                continue

        raise AllProvidersFailedError(errors)

    async def dispatch_stream(
        self,
        request: LLMRequest,
        preferred_model: Optional[LLMModel] = None,
    ) -> AsyncIterator[str]:
        """Streaming dispatch with fallback."""
        chain = self._get_fallback_chain(preferred_model)
        if not chain:
            raise AllProvidersFailedError([
                LLMProviderError("all", "No providers available")
            ])

        errors: list[LLMProviderError] = []
        for model in chain:
            provider = self._factory.create(model)
            try:
                async for chunk in provider.stream(request):
                    yield chunk
                return  # Success, exit
            except LLMProviderError as e:
                logger.warning(f"Stream {model.value} failed: {e}, trying next...")
                errors.append(e)
                continue

        raise AllProvidersFailedError(errors)
