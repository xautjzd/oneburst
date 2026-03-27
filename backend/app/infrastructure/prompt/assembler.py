"""Prompt assembler: L1-L5 layered prompt construction.

Dynamically assembles system prompt and user prompt from 5 layers.
"""

from __future__ import annotations

from typing import Optional

from app.domain.entities import (
    GenerationRequest,
    LLMRequest,
    Platform,
    ViralStructureCard,
)
from app.domain.interfaces import ABCPromptAssembler
from app.infrastructure.prompt.templates import (
    L1_TEMPLATES,
    L2_VIRAL_METHODOLOGY,
    L3_GOAL_TEMPLATES,
    OUTPUT_FORMAT_INSTRUCTION,
    VERSION_TEMPLATES,
)


class PromptAssembler(ABCPromptAssembler):
    """Assembles L1-L5 prompt layers into a complete LLMRequest."""

    def assemble(
        self,
        platform: Platform,
        request: GenerationRequest,
        version: str,
        reference: Optional[ViralStructureCard] = None,
    ) -> LLMRequest:
        system_prompt = self._build_system_prompt(platform, request, version)
        user_prompt = self._build_user_prompt(request, reference)
        return LLMRequest(
            system_prompt=system_prompt,
            user_prompt=user_prompt,
        )

    def _build_system_prompt(
        self,
        platform: Platform,
        request: GenerationRequest,
        version: str,
    ) -> str:
        """System prompt = L1 (platform) + L2 (methodology) + L3 (goal) + version style."""
        parts: list[str] = []

        # L1: Platform norms
        l1 = L1_TEMPLATES.get(platform.value, "")
        if l1:
            parts.append(l1)

        # L2: Viral methodology
        parts.append(L2_VIRAL_METHODOLOGY)

        # L3: Content goal strategy
        l3 = L3_GOAL_TEMPLATES.get(request.goal.value, "")
        if l3:
            parts.append(l3)

        # Version style
        vs = VERSION_TEMPLATES.get(version, "")
        if vs:
            parts.append(vs)

        return "\n\n".join(parts)

    def _build_user_prompt(
        self,
        request: GenerationRequest,
        reference: Optional[ViralStructureCard] = None,
    ) -> str:
        """User prompt = L4 (reference) + L5 (user input) + output format."""
        parts: list[str] = []

        # L4: Reference viral structure (if provided)
        if reference:
            parts.append(self._format_reference(reference))

        # L5: User input
        parts.append(self._format_user_input(request))

        # Output format
        parts.append(OUTPUT_FORMAT_INSTRUCTION)

        return "\n\n".join(parts)

    def _format_reference(self, ref: ViralStructureCard) -> str:
        """Format viral structure card into prompt section."""
        lines = ["## 爆款参考结构（请借鉴以下爆款要素生成内容）"]
        if ref.title_structure:
            lines.append(f"- 标题结构模式：{ref.title_structure}")
        if ref.opening_hook:
            lines.append(f"- 开篇Hook类型：{ref.opening_hook}")
        if ref.content_rhythm:
            lines.append(f"- 内容节奏：{ref.content_rhythm}")
        if ref.emotion_curve:
            lines.append(f"- 情绪曲线：{ref.emotion_curve}")
        if ref.cta_pattern:
            lines.append(f"- CTA模式：{ref.cta_pattern}")
        if ref.tag_strategy:
            lines.append(f"- 标签策略：{ref.tag_strategy}")
        if ref.platform_tone:
            lines.append(f"- 平台语态：{ref.platform_tone}")
        if ref.summary:
            lines.append(f"- 综合分析：{ref.summary}")
        return "\n".join(lines)

    def _format_user_input(self, request: GenerationRequest) -> str:
        """Format user input into prompt section."""
        lines = ["## 创作需求"]
        lines.append(f"- 主题/产品名称：{request.topic}")
        lines.append(f"- 内容目标：{request.goal.value}")

        if request.audience:
            lines.append(f"- 目标受众：{request.audience}")

        if request.selling_points:
            lines.append("- 核心卖点/关键信息：")
            for i, point in enumerate(request.selling_points, 1):
                lines.append(f"  {i}. {point}")

        return "\n".join(lines)
