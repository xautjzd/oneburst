"""Content post-processor.

Enforces platform rules: character limits, emoji/tag formatting,
content safety filtering.
"""

from __future__ import annotations

import re

from app.domain.entities import (
    GeneratedContent,
    Platform,
    PLATFORM_CONFIG,
)
from app.domain.interfaces import ABCPostProcessor


# Basic sensitive word list (expandable)
SENSITIVE_WORDS = [
    "赌博", "色情", "毒品", "暴力", "自杀", "枪支", "炸弹",
]


class PostProcessor(ABCPostProcessor):
    """Enforces platform rules and content safety."""

    def process(self, content: GeneratedContent, platform: Platform) -> GeneratedContent:
        content = self._enforce_char_limits(content, platform)
        content = self._format_tags(content, platform)
        content = self._inject_emoji(content, platform)
        content = self._safety_filter(content)
        return content

    def _enforce_char_limits(
        self, content: GeneratedContent, platform: Platform
    ) -> GeneratedContent:
        cfg = PLATFORM_CONFIG.get(platform, {})
        max_chars = cfg.get("max_chars")
        if max_chars and len(content.body) > max_chars:
            # Truncate at last complete sentence before limit
            truncated = content.body[:max_chars]
            last_period = max(
                truncated.rfind("。"),
                truncated.rfind("！"),
                truncated.rfind("？"),
                truncated.rfind("."),
                truncated.rfind("\n"),
            )
            if last_period > max_chars * 0.7:
                truncated = truncated[:last_period + 1]
            content.body = truncated

        # Title limit is enforced in prompt, not post-processor
        # This preserves the LLM-generated title integrity

        return content

    def _format_tags(
        self, content: GeneratedContent, platform: Platform
    ) -> GeneratedContent:
        """Format tags per platform convention."""
        if not content.tags:
            return content

        cfg = PLATFORM_CONFIG.get(platform, {})
        tag_range = cfg.get("tag_count", (3, 20))

        # Trim excess tags
        if len(content.tags) > tag_range[1]:
            content.tags = content.tags[:tag_range[1]]

        # Platform-specific formatting
        if platform == Platform.WEIBO:
            content.tags = [f"#{t}#" if not t.startswith("#") else t for t in content.tags]
        elif platform == Platform.X:
            content.tags = [f"#{t}" if not t.startswith("#") else t for t in content.tags]
        # Xiaohongshu tags stay plain (inserted at end)

        return content

    def _inject_emoji(
        self, content: GeneratedContent, platform: Platform
    ) -> GeneratedContent:
        """Ensure appropriate emoji usage per platform."""
        if platform == Platform.XIAOHONGSHU:
            # Check if body already has emoji
            has_emoji = bool(re.search(r"[\U0001F300-\U0001FAFF]", content.body))
            if not has_emoji:
                # Add subtle emoji markers at paragraph breaks
                lines = content.body.split("\n")
                markers = ["✨", "💡", "📌", "🔥", "💪", "🎯"]
                for i in range(min(len(lines), len(markers))):
                    if lines[i].strip() and not lines[i].strip()[0] in "✨💡📌🔥💪🎯":
                        lines[i] = f"{markers[i % len(markers)]} {lines[i]}"
                content.body = "\n".join(lines)
        return content

    def _safety_filter(self, content: GeneratedContent) -> GeneratedContent:
        """Filter sensitive/prohibited content."""
        for word in SENSITIVE_WORDS:
            if word in content.body:
                content.body = content.body.replace(word, "***")
            if word in content.title:
                content.title = content.title.replace(word, "***")
        return content
