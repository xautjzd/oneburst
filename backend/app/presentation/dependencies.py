"""FastAPI dependency injection wiring.

Creates and provides service instances to route handlers.
Dependency Inversion: routes depend on ABCs, DI provides concrete implementations.
"""

from __future__ import annotations

import logging
import os
from functools import lru_cache

from app.application.generation_service import GenerationService
from app.application.reference_service import ReferenceService
from app.domain.repositories import ABCHistoryRepository
from app.infrastructure.llm.dispatcher import LLMDispatcher
from app.infrastructure.llm.factory import LLMProviderFactory
from app.infrastructure.persistence.inmemory_history_repository import InMemoryHistoryRepository
from app.infrastructure.persistence.supabase_history_repository import SupabaseHistoryRepository
from app.infrastructure.postprocessing.postprocessor import PostProcessor
from app.infrastructure.prompt.assembler import PromptAssembler
from app.infrastructure.reference.analyzer import ReferenceAnalyzer
from app.infrastructure.scoring.scorer import ContentScorer


@lru_cache
def get_dispatcher() -> LLMDispatcher:
    return LLMDispatcher(factory=LLMProviderFactory)


@lru_cache
def get_prompt_assembler() -> PromptAssembler:
    return PromptAssembler()


@lru_cache
def get_post_processor() -> PostProcessor:
    return PostProcessor()


@lru_cache
def get_scorer() -> ContentScorer:
    return ContentScorer()


@lru_cache
def get_generation_service() -> GenerationService:
    return GenerationService(
        prompt_assembler=get_prompt_assembler(),
        dispatcher=get_dispatcher(),
        post_processor=get_post_processor(),
        scorer=get_scorer(),
        history_repo=get_history_repository(),
    )


@lru_cache
def get_reference_analyzer() -> ReferenceAnalyzer:
    return ReferenceAnalyzer(dispatcher=get_dispatcher())


@lru_cache
def get_reference_service() -> ReferenceService:
    return ReferenceService(analyzer=get_reference_analyzer())


def get_history_repository() -> ABCHistoryRepository:
    """Factory for history repository.

    Uses Supabase if configured, otherwise falls back to in-memory.
    """
    import sys
    from app.config import settings
    
    supabase_url = settings.supabase_url
    supabase_key = settings.supabase_service_key
    
    print(f"[DEBUG] get_history_repository: URL={'set' if supabase_url else 'None'}, KEY={'set' if supabase_key else 'None'}", file=sys.stderr)

    if supabase_url and supabase_key:
        from app.infrastructure.persistence.supabase_client import get_supabase_client
        print(f"[DEBUG] Using SupabaseHistoryRepository", file=sys.stderr)
        return SupabaseHistoryRepository(get_supabase_client())

    print(f"[DEBUG] Using InMemoryHistoryRepository", file=sys.stderr)
    return InMemoryHistoryRepository()
