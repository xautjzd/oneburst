"""FastAPI dependency injection wiring.

Creates and provides service instances to route handlers.
Dependency Inversion: routes depend on ABCs, DI provides concrete implementations.
"""

from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager
from functools import lru_cache
from typing import Optional
from uuid import UUID

from fastapi import Depends, HTTPException, Request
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


def get_current_user_id(request: Request) -> Optional[str]:
    """Extract user ID from Authorization header.
    
    Returns None if not authenticated (for backward compatibility).
    """
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None
    
    token = auth_header.split(" ")[1]
    
    try:
        supabase: Optional["Client"] = getattr(request.app.state, "supabase", None)
        if supabase:
            user = supabase.auth.get_user(token)
            return user.user.id if user.user else None
    except Exception:
        return None
    
    return None


def require_user_id(request: Request) -> str:
    """Require user ID from Authorization header.
    
    Raises HTTPException if not authenticated.
    """
    user_id = get_current_user_id(request)
    if not user_id:
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )
    return user_id


def get_history_repository(user_id: Optional[str] = None) -> ABCHistoryRepository:
    """Factory for history repository.

    Uses Supabase if configured, otherwise falls back to in-memory.
    Filters by user_id if provided for user isolation.
    Note: Creates a new instance per call to support user isolation.
    """
    import sys
    from app.config import settings
    
    supabase_url = settings.supabase_url
    supabase_key = settings.supabase_service_key
    
    print(f"[DEBUG] get_history_repository: URL={'set' if supabase_url else 'None'}, KEY={'set' if supabase_key else 'None'}, user_id={user_id}", file=sys.stderr)

    if supabase_url and supabase_key:
        from app.infrastructure.persistence.supabase_client import get_supabase_client
        print(f"[DEBUG] Using SupabaseHistoryRepository", file=sys.stderr)
        return SupabaseHistoryRepository(get_supabase_client(), owner_id=user_id)

    print(f"[DEBUG] Using InMemoryHistoryRepository", file=sys.stderr)
    return InMemoryHistoryRepository(owner_id=user_id)


def get_history_repository_for_service(user_id: Optional[str] = Depends(get_current_user_id)) -> ABCHistoryRepository:
    """Get history repository for GenerationService with user isolation."""
    return get_history_repository(user_id)


def get_generation_service(
    history_repo: ABCHistoryRepository = Depends(get_history_repository_for_service),
) -> GenerationService:
    """Get generation service with user-isolated history repository."""
    return GenerationService(
        prompt_assembler=get_prompt_assembler(),
        dispatcher=get_dispatcher(),
        post_processor=get_post_processor(),
        scorer=get_scorer(),
        history_repo=history_repo,
    )


@lru_cache
def get_reference_analyzer() -> ReferenceAnalyzer:
    return ReferenceAnalyzer(dispatcher=get_dispatcher())


@lru_cache
def get_reference_service() -> ReferenceService:
    return ReferenceService(analyzer=get_reference_analyzer())
