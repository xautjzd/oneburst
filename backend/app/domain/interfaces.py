"""Domain interfaces (ABCs) for ContentBlast.

All abstract base classes live here. Infrastructure layer provides
concrete implementations. Application layer depends only on these ABCs.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import AsyncIterator, Optional

from app.domain.entities import (
    GeneratedContent,
    GenerationRequest,
    LLMModel,
    LLMRequest,
    LLMResponse,
    Platform,
    QualityScore,
    ViralStructureCard,
)


class ABCLLMProvider(ABC):
    """Abstract LLM provider. Each vendor implements this interface.

    Liskov Substitution: any provider can replace any other.
    """

    @property
    @abstractmethod
    def model_name(self) -> LLMModel:
        """Unique model identifier."""

    @abstractmethod
    async def generate(self, request: LLMRequest) -> LLMResponse:
        """Full (non-streaming) generation."""

    @abstractmethod
    async def stream(self, request: LLMRequest) -> AsyncIterator[str]:
        """Streaming generation. Yields text deltas."""

    @abstractmethod
    async def validate_key(self) -> bool:
        """Check if the configured API key is valid."""


class ABCLLMDispatcher(ABC):
    """Routes LLM requests with recommendation and fallback.

    Open/Closed: new routing strategies extend, don't modify.
    """

    @abstractmethod
    async def dispatch(
        self,
        request: LLMRequest,
        preferred_model: Optional[LLMModel] = None,
    ) -> LLMResponse:
        """Route to provider with fallback on failure."""

    @abstractmethod
    async def dispatch_stream(
        self,
        request: LLMRequest,
        preferred_model: Optional[LLMModel] = None,
    ) -> AsyncIterator[str]:
        """Streaming dispatch with same fallback semantics."""

    @abstractmethod
    def recommend(self, request: GenerationRequest) -> LLMModel:
        """Intelligent model recommendation based on request characteristics."""


class ABCPromptAssembler(ABC):
    """Assembles L1-L5 prompt layers into final system + user prompt.

    Single Responsibility: only prompt construction.
    """

    @abstractmethod
    def assemble(
        self,
        platform: Platform,
        request: GenerationRequest,
        version: str,
        reference: Optional[ViralStructureCard] = None,
    ) -> LLMRequest:
        """Build complete LLMRequest from layered prompt components."""


class ABCContentScorer(ABC):
    """Scores generated content across 5 dimensions.

    Interface Segregation: scoring is independent from generation.
    """

    @abstractmethod
    def score(self, content: GeneratedContent, platform: Platform) -> QualityScore:
        """Return QualityScore with per-dimension breakdown."""


class ABCPostProcessor(ABC):
    """Post-processes LLM output: char limits, emoji, safety.

    Single Responsibility: only output normalization.
    """

    @abstractmethod
    def process(self, content: GeneratedContent, platform: Platform) -> GeneratedContent:
        """Apply platform rules, formatting, and safety filters."""


class ABCReferenceAnalyzer(ABC):
    """Analyzes reference content to extract viral structure elements.

    Single Responsibility: only reference analysis.
    """

    @abstractmethod
    async def analyze(
        self, text: str, strength: str = "medium"
    ) -> ViralStructureCard:
        """Parse reference text and return structured viral elements."""
