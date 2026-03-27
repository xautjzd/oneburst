"""Core generation service.

Orchestrates: input → prompt assembly → LLM dispatch → post-processing → scoring → persistence.
"""

from __future__ import annotations

import asyncio
import json
import logging
import uuid
from dataclasses import dataclass, field
from typing import AsyncIterator, Optional

from app.domain.entities import (
    ContentGoal,
    ContentVersion,
    GeneratedContent,
    GenerationRequest,
    GenerationResult,
    LLMModel,
    Platform,
    QualityScore,
    ViralStructureCard,
)
from app.domain.interfaces import (
    ABCContentScorer,
    ABCLLMDispatcher,
    ABCPostProcessor,
    ABCPromptAssembler,
)
from app.domain.repositories import (
    ABCHistoryRepository,
    SaveContentCommand,
    SaveDimensionCommand,
    SaveHistoryCommand,
    SaveScoreCommand,
)

logger = logging.getLogger(__name__)


@dataclass
class StreamEvent:
    """SSE event payload."""
    event: str  # "progress" | "chunk" | "content_complete" | "all_complete" | "error"
    data: dict


@dataclass
class GenerationTask:
    task_id: str
    request: GenerationRequest
    reference: Optional[ViralStructureCard] = None
    results: list[GenerationResult] = field(default_factory=list)


# In-memory store for active generation tasks
_active_tasks: dict[str, GenerationTask] = {}


def _get_versions_by_goal(goal: ContentGoal) -> list[ContentVersion]:
    """根据内容目标自动决定生成哪种版本的内容."""
    mapping = {
        ContentGoal.GROWTH: ContentVersion.VIRAL,
        ContentGoal.BRANDING: ContentVersion.HEARTFELT,
        ContentGoal.CONVERSION: ContentVersion.INFORMATIVE,
        ContentGoal.TRAFFIC: ContentVersion.VIRAL,
        ContentGoal.ENGAGEMENT: ContentVersion.VIRAL,
    }
    return [mapping.get(goal, ContentVersion.VIRAL)]


class GenerationService:
    """Orchestrates the full content generation pipeline."""

    def __init__(
        self,
        prompt_assembler: ABCPromptAssembler,
        dispatcher: ABCLLMDispatcher,
        post_processor: ABCPostProcessor,
        scorer: ABCContentScorer,
        history_repo: Optional[ABCHistoryRepository] = None,
    ):
        self._assembler = prompt_assembler
        self._dispatcher = dispatcher
        self._processor = post_processor
        self._scorer = scorer
        self._history_repo = history_repo

    def create_task(
        self,
        request: GenerationRequest,
        reference: Optional[ViralStructureCard] = None,
    ) -> str:
        """Create a generation task and return its ID."""
        task_id = str(uuid.uuid4())[:8]
        _active_tasks[task_id] = GenerationTask(
            task_id=task_id, request=request, reference=reference
        )
        return task_id

    def get_task(self, task_id: str) -> Optional[GenerationTask]:
        return _active_tasks.get(task_id)

    async def generate_stream(self, task_id: str) -> AsyncIterator[StreamEvent]:
        """Stream generation results for all platforms × versions."""
        import sys
        print(f"DEBUG: generate_stream called for task_id={task_id}", file=sys.stderr)
        task = _active_tasks.get(task_id)
        print(f"DEBUG: task found: {task is not None}", file=sys.stderr)
        if not task:
            yield StreamEvent(event="error", data={"error": "Task not found"})
            return

        request = task.request
        versions = _get_versions_by_goal(request.goal)

        # Determine preferred model
        preferred = request.llm_model
        if not preferred:
            preferred = self._dispatcher.recommend(request)

        # Generate for each platform × version combination
        total_combos = len(request.platforms) * len(versions)
        completed = 0

        # Create coroutines for parallel generation
        async def generate_one(
            platform: Platform, version: ContentVersion
        ) -> AsyncIterator[StreamEvent]:
            pv_key = f"{platform.value}:{version.value}"

            yield StreamEvent(
                event="progress",
                data={
                    "platform": platform.value,
                    "version": version.value,
                    "status": "generating",
                    "model": preferred.value if preferred else "auto",
                },
            )

            try:
                # Assemble prompt
                llm_request = self._assembler.assemble(
                    platform=platform,
                    request=request,
                    version=version.value,
                    reference=task.reference,
                )

                # Stream from LLM
                full_text = ""
                prev_parsed = {"title": "", "body": "", "tags": "", "cta": ""}
                title_sent = False
                tags_sent = False
                cta_sent = False
                
                async for chunk in self._dispatcher.dispatch_stream(
                    llm_request, preferred_model=preferred
                ):
                    full_text += chunk
                    
                    # Parse plain text output
                    parsed = self._parse_plain_text(full_text)
                    
                    # Send title event if new title found
                    if parsed["title"] and parsed["title"] != prev_parsed["title"]:
                        yield StreamEvent(
                            event="title",
                            data={
                                "platform": platform.value,
                                "version": version.value,
                                "text": parsed["title"],
                            },
                        )
                        title_sent = True
                    
                    # Send body delta event if new body content found
                    if parsed["body"] and parsed["body"] != prev_parsed["body"]:
                        body_delta = self._extract_delta(prev_parsed["body"], parsed["body"])
                        if body_delta:
                            yield StreamEvent(
                                event="body",
                                data={
                                    "platform": platform.value,
                                    "version": version.value,
                                    "delta": body_delta,
                                },
                            )
                    
                    # Send tags event if new tags found
                    if parsed["tags"] and parsed["tags"] != prev_parsed["tags"]:
                        yield StreamEvent(
                            event="tags",
                            data={
                                "platform": platform.value,
                                "version": version.value,
                                "text": parsed["tags"],
                            },
                        )
                        tags_sent = True
                    
                    # Send CTA event if new CTA found
                    if parsed["cta"] and parsed["cta"] != prev_parsed["cta"]:
                        yield StreamEvent(
                            event="cta",
                            data={
                                "platform": platform.value,
                                "version": version.value,
                                "text": parsed["cta"],
                            },
                        )
                        cta_sent = True
                    
                    prev_parsed = parsed

                # Parse final LLM output for storage
                final_parsed = self._parse_plain_text(full_text)
                
                # Use parsed content, fallback to original parsing if needed
                tags_list = []
                if final_parsed["tags"]:
                    # Split by Chinese comma, comma, or Chinese enumeration
                    import re
                    tags_list = [t.strip() for t in re.split(r'[、，,]', final_parsed["tags"]) if t.strip()]
                
                content = GeneratedContent(
                    platform=platform,
                    version=version,
                    title=final_parsed["title"] or "",
                    body=final_parsed["body"] or "",
                    tags=tags_list,
                    cta=final_parsed["cta"] or "",
                    model_used=preferred,
                )

                # Post-process
                content = self._processor.process(content, platform)

                # Score
                score = self._scorer.score(content, platform)

                # Store result
                result = GenerationResult(content=content, score=score)
                task.results.append(result)

                yield StreamEvent(
                    event="content_complete",
                    data={
                        "platform": platform.value,
                        "version": version.value,
                        "content": {
                            "title": content.title,
                            "body": content.body,
                            "tags": content.tags,
                            "cta": content.cta,
                            "model_used": content.model_used.value if content.model_used else None,
                        },
                        "score": {
                            "total": score.total,
                            "grade": score.grade.value,
                            "dimensions": [
                                {
                                    "name": d.name,
                                    "label": d.label,
                                    "weight": d.weight,
                                    "score": d.score,
                                    "suggestions": d.suggestions,
                                }
                                for d in score.dimensions
                            ],
                        },
                    },
                )

            except Exception as e:
                logger.error(f"Generation failed for {pv_key}: {e}")
                yield StreamEvent(
                    event="error",
                    data={
                        "platform": platform.value,
                        "version": version.value,
                        "error": str(e),
                    },
                )

        # Execute all platform × version combinations
        for platform in request.platforms:
            for version in versions:
                async for event in generate_one(platform, version):
                    yield event
                completed += 1

        # Persist to history
        logger.info(f"Checking history save: repo={type(self._history_repo).__name__ if self._history_repo else None}, results={len(task.results) if task.results else 0}")
        if self._history_repo and task.results:
            logger.info(f"Saving history for task {task_id}, results count={len(task.results)}")
            try:
                record_id = await self._save_to_history(task)
                logger.info(f"History saved successfully for task {task_id}, record_id={record_id}")
            except Exception as e:
                logger.error(f"Failed to save history: {e}", exc_info=True)
        else:
            logger.warning(f"Cannot save history: repo={self._history_repo}, results={len(task.results) if task.results else 0}")

        yield StreamEvent(
            event="all_complete",
            data={
                "task_id": task_id,
                "completed": completed,
                "total": total_combos,
            },
        )

    async def _save_to_history(self, task: GenerationTask) -> str:
        """Save generation results to history repository."""
        try:
            command = SaveHistoryCommand(
                topic=task.request.topic,
                goal=task.request.goal.value,
                platforms=[p.value for p in task.request.platforms],
                audience=task.request.audience,
                selling_points=task.request.selling_points,
                style=None,
                llm_model=task.request.llm_model.value if task.request.llm_model else None,
                reference_text=task.request.reference_text,
                analysis_strength=task.request.analysis_strength.value,
                contents=[
                    SaveContentCommand(
                        platform=r.content.platform.value,
                        version=str(r.content.version),
                        title=r.content.title,
                        body=r.content.body,
                        tags=r.content.tags,
                        cta=r.content.cta,
                        model_used=r.content.model_used.value if r.content.model_used else None,
                        score=SaveScoreCommand(
                            total=r.score.total,
                            grade=str(r.score.grade),
                            dimensions=[
                                SaveDimensionCommand(
                                    name=d.name,
                                    label=d.label,
                                    weight=d.weight,
                                    score=d.score,
                                    suggestions=d.suggestions,
                                )
                                for d in r.score.dimensions
                            ],
                        ) if r.score else None,
                    )
                    for r in task.results
                ],
            )
            record_id = await self._history_repo.save(command)
            logger.info(f"History saved: {record_id}")
            return record_id
        except Exception as e:
            logger.error(f"Failed to save history: {e}", exc_info=True)
            raise

    def _parse_plain_text(self, raw: str) -> dict:
        """Parse plain text format from LLM output.
        
        Expected format:
            标题：【xxx】
            
            正文：
            xxx
            xxx
            ...
            
            标签：xxx，xxx，xxx
            
            行动引导：xxx
        """
        import re
        
        result = {
            "title": "",
            "body": "",
            "tags": "",
            "cta": "",
        }
        
        # Extract title: 【xxx】 or 标题：xxx
        title_match = re.search(r'【([^】]+)】', raw)
        if title_match:
            result["title"] = title_match.group(1).strip()
        else:
            title_match = re.search(r'标题[：:]\s*(.+?)(?:\n|$)', raw)
            if title_match:
                result["title"] = title_match.group(1).strip()
        
        # Extract body: everything between "正文：" and "标签：" or "行动引导："
        body_match = re.search(r'正文[：:]\s*\n(.*?)(?:标签[：:]|行动引导[：:]|$)', raw, re.DOTALL)
        if body_match:
            result["body"] = body_match.group(1).strip()
        
        # Extract tags: after "标签："
        tags_match = re.search(r'标签[：:]\s*(.+?)(?:行动引导[：:]|$)', raw, re.DOTALL)
        if tags_match:
            result["tags"] = tags_match.group(1).strip()
        
        # Extract CTA: after "行动引导："
        cta_match = re.search(r'行动引导[：:]\s*(.+?)$', raw, re.DOTALL)
        if cta_match:
            result["cta"] = cta_match.group(1).strip()
        
        return result
    
    def _extract_delta(self, old_text: str, new_text: str) -> str:
        """Extract the delta (new content) between old and new text."""
        if new_text.startswith(old_text):
            return new_text[len(old_text):]
        return new_text
