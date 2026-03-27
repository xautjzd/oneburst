"""Reference content analyzer.

Uses LLM to extract viral structure elements from user-provided content.
"""

from __future__ import annotations

import json
import logging

from app.domain.entities import LLMRequest, ViralStructureCard
from app.domain.exceptions import ReferenceAnalysisError
from app.domain.interfaces import ABCLLMDispatcher, ABCReferenceAnalyzer

logger = logging.getLogger(__name__)

ANALYSIS_PROMPT_TEMPLATE = """你是一位社交媒体爆款内容分析专家。请分析以下内容的爆款要素结构。

分析强度：{strength_label}

{strength_instruction}

## 待分析内容：
{content}

## 输出要求
请严格以JSON格式输出分析结果：
```json
{{
    "title_structure": "标题结构模式分析（数字型/疑问型/冲突型/故事型等）",
    "opening_hook": "开篇Hook类型分析（痛点/悬念/反常识/共情开场）",
    "content_rhythm": "内容节奏分析（段落长度、分段逻辑、信息密度）",
    "emotion_curve": "情绪曲线分析（情绪起伏节奏描述）",
    "cta_pattern": "CTA模式分析（互动引导的类型、位置、语气）",
    "tag_strategy": "标签策略分析（标签数量、热词密度、长尾词比例）",
    "platform_tone": "平台语态分析（口语化程度、emoji使用、句式风格）",
    "summary": "综合分析摘要（一段话概括这条内容的爆款核心逻辑）"
}}
```
只输出JSON，不要有其他文字。"""

STRENGTH_INSTRUCTIONS = {
    "low": "请仅从大框架层面进行简要分析，关注整体结构和主要模式。",
    "medium": "请进行中等深度分析，提取可借鉴的结构特征和内容策略。",
    "high": "请进行深度详细分析，精确提取每个维度的具体特征，包括风格细节和技巧。",
}

STRENGTH_LABELS = {
    "low": "低强度（仅参考框架）",
    "medium": "中强度（结构借鉴）",
    "high": "高强度（深度模仿风格）",
}


class ReferenceAnalyzer(ABCReferenceAnalyzer):
    """Analyzes reference content via LLM to extract viral structure."""

    def __init__(self, dispatcher: ABCLLMDispatcher):
        self._dispatcher = dispatcher

    async def analyze(
        self, text: str, strength: str = "medium"
    ) -> ViralStructureCard:
        if not text.strip():
            raise ReferenceAnalysisError("Reference text is empty")

        prompt = ANALYSIS_PROMPT_TEMPLATE.format(
            content=text[:5000],  # Cap input length
            strength_label=STRENGTH_LABELS.get(strength, STRENGTH_LABELS["medium"]),
            strength_instruction=STRENGTH_INSTRUCTIONS.get(
                strength, STRENGTH_INSTRUCTIONS["medium"]
            ),
        )

        request = LLMRequest(
            system_prompt="你是社交媒体爆款内容分析专家。请以JSON格式输出分析结果。",
            user_prompt=prompt,
            max_tokens=2048,
            temperature=0.3,
        )

        try:
            response = await self._dispatcher.dispatch(request)
            return self._parse_response(response.content)
        except Exception as e:
            logger.error(f"Reference analysis failed: {e}")
            raise ReferenceAnalysisError(f"Analysis failed: {e}")

    def _parse_response(self, raw: str) -> ViralStructureCard:
        """Parse LLM JSON response into ViralStructureCard."""
        # Extract JSON from possible markdown code blocks
        cleaned = raw.strip()
        if "```json" in cleaned:
            start = cleaned.index("```json") + 7
            end = cleaned.index("```", start)
            cleaned = cleaned[start:end].strip()
        elif "```" in cleaned:
            start = cleaned.index("```") + 3
            end = cleaned.index("```", start)
            cleaned = cleaned[start:end].strip()

        try:
            data = json.loads(cleaned)
        except json.JSONDecodeError:
            logger.warning(f"Failed to parse reference analysis JSON: {cleaned[:200]}")
            return ViralStructureCard(summary=cleaned[:500])

        return ViralStructureCard(
            title_structure=data.get("title_structure", ""),
            opening_hook=data.get("opening_hook", ""),
            content_rhythm=data.get("content_rhythm", ""),
            emotion_curve=data.get("emotion_curve", ""),
            cta_pattern=data.get("cta_pattern", ""),
            tag_strategy=data.get("tag_strategy", ""),
            platform_tone=data.get("platform_tone", ""),
            summary=data.get("summary", ""),
        )
