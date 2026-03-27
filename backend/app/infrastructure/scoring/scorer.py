"""Content quality scoring engine.

5-dimension rule-based scoring system:
- Title attractiveness (25%)
- Platform native feel (20%)
- Content structure (20%)
- Engagement guidance (20%)
- Keyword SEO (15%)
"""

from __future__ import annotations

import re

from app.domain.entities import (
    GeneratedContent,
    Platform,
    PLATFORM_CONFIG,
    QualityScore,
    ScoreDimension,
)
from app.domain.interfaces import ABCContentScorer


class ContentScorer(ABCContentScorer):
    """Rule-based 5-dimension content quality scorer."""

    def score(self, content: GeneratedContent, platform: Platform) -> QualityScore:
        dimensions = [
            self._score_title(content, platform),
            self._score_platform_feel(content, platform),
            self._score_structure(content, platform),
            self._score_engagement(content, platform),
            self._score_seo(content, platform),
        ]
        return QualityScore(dimensions=dimensions)

    def _score_title(self, content: GeneratedContent, platform: Platform) -> ScoreDimension:
        score = 50
        suggestions: list[str] = []
        title = content.title

        if not title:
            return ScoreDimension(
                name="title_attractiveness", label="标题吸引力",
                weight=0.25, score=0, suggestions=["缺少标题"]
            )

        # Number presence (+15)
        if re.search(r"\d+", title):
            score += 15
        else:
            suggestions.append("建议在标题中加入具体数字")

        # Question/conflict pattern (+10)
        if any(c in title for c in "？?为什么怎么如何"):
            score += 10
        elif any(w in title for w in ["别再", "你以为", "其实", "竟然", "居然"]):
            score += 10
        else:
            suggestions.append("建议使用疑问或冲突式标题增加点击欲")

        # Emoji presence for Xiaohongshu (+10)
        has_emoji = bool(re.search(r"[\U0001F300-\U0001FAFF]", title))
        if platform == Platform.XIAOHONGSHU:
            if has_emoji:
                score += 10
            else:
                suggestions.append("小红书标题建议添加emoji增强视觉吸引")

        # Length check
        cfg = PLATFORM_CONFIG.get(platform, {})
        max_title = cfg.get("title_max")
        if max_title and len(title) > max_title:
            score -= 10
            suggestions.append(f"标题超过{max_title}字，建议精简")
        elif max_title and len(title) < 5:
            score -= 10
            suggestions.append("标题过短，建议丰富内容")

        # FOMO elements (+5)
        if any(w in title for w in ["必看", "必收", "错过", "最后", "限时", "绝了"]):
            score += 5

        return ScoreDimension(
            name="title_attractiveness", label="标题吸引力",
            weight=0.25, score=min(100, max(0, score)), suggestions=suggestions
        )

    def _score_platform_feel(self, content: GeneratedContent, platform: Platform) -> ScoreDimension:
        score = 50
        suggestions: list[str] = []
        body = content.body

        if platform == Platform.XIAOHONGSHU:
            # Check for conversational tone markers
            casual_markers = ["姐妹", "真的", "绝了", "谁懂", "yyds", "太绝了", "宝子"]
            found = sum(1 for m in casual_markers if m in body)
            score += min(20, found * 7)
            if found == 0:
                suggestions.append("建议添加小红书口语化表达增强原生感")

            # Emoji density
            emoji_count = len(re.findall(r"[\U0001F300-\U0001FAFF]", body))
            if emoji_count >= 5:
                score += 15
            elif emoji_count >= 2:
                score += 8
            else:
                suggestions.append("建议增加emoji使用，增强视觉节奏")

        elif platform == Platform.WEIBO:
            # Topic tag presence
            if "#" in body:
                score += 15
            else:
                suggestions.append("建议添加#话题标签#增加曝光")

            # Info density
            if len(body) >= 100:
                score += 10

        elif platform == Platform.X:
            # Conciseness check
            if len(body) <= 280:
                score += 15
            else:
                suggestions.append("单条推文应控制在280字符以内")

            # Hashtag format
            if "#" in body:
                score += 10

        return ScoreDimension(
            name="platform_native_feel", label="平台原生感",
            weight=0.20, score=min(100, max(0, score)), suggestions=suggestions
        )

    def _score_structure(self, content: GeneratedContent, platform: Platform) -> ScoreDimension:
        score = 40
        suggestions: list[str] = []
        body = content.body

        # Hook presence (first 50 chars should be compelling)
        first_line = body.split("\n")[0] if body else ""
        if len(first_line) > 10:
            score += 15
        else:
            suggestions.append("开篇Hook不够有力，建议增强前3行吸引力")

        # Paragraph structure
        paragraphs = [p.strip() for p in body.split("\n") if p.strip()]
        if len(paragraphs) >= 3:
            score += 15
        else:
            suggestions.append("内容段落偏少，建议丰富结构层次")

        # CTA presence
        if content.cta:
            score += 15
        else:
            suggestions.append("缺少明确的互动引导（CTA）")

        # Adequate content length
        cfg = PLATFORM_CONFIG.get(platform, {})
        max_chars = cfg.get("max_chars", 1000)
        if len(body) >= max_chars * 0.3:
            score += 15
        else:
            suggestions.append("内容偏短，建议补充更多有价值的信息")

        return ScoreDimension(
            name="content_structure", label="内容结构完整性",
            weight=0.20, score=min(100, max(0, score)), suggestions=suggestions
        )

    def _score_engagement(self, content: GeneratedContent, platform: Platform) -> ScoreDimension:
        score = 40
        suggestions: list[str] = []
        body = content.body + " " + content.cta

        # Question marks (engagement triggers)
        question_count = body.count("？") + body.count("?")
        if question_count >= 2:
            score += 20
        elif question_count >= 1:
            score += 10
        else:
            suggestions.append("建议添加提问引导用户评论互动")

        # CTA strength
        cta_keywords = ["评论", "留言", "转发", "收藏", "关注", "点赞", "分享",
                        "告诉我", "你觉得", "你们", "reply", "retweet", "follow"]
        cta_found = sum(1 for k in cta_keywords if k in body.lower())
        if cta_found >= 2:
            score += 20
        elif cta_found >= 1:
            score += 10
        else:
            suggestions.append("互动引导偏弱，建议明确引导用户行动")

        # Tags count
        tag_cfg = PLATFORM_CONFIG.get(platform, {}).get("tag_count", (3, 10))
        tag_count = len(content.tags)
        if tag_cfg[0] <= tag_count <= tag_cfg[1]:
            score += 20
        elif tag_count > 0:
            score += 10
            suggestions.append(f"标签数量建议{tag_cfg[0]}-{tag_cfg[1]}个")
        else:
            suggestions.append("缺少标签，将影响内容曝光")

        return ScoreDimension(
            name="engagement_guidance", label="互动引导强度",
            weight=0.20, score=min(100, max(0, score)), suggestions=suggestions
        )

    def _score_seo(self, content: GeneratedContent, platform: Platform) -> ScoreDimension:
        score = 50
        suggestions: list[str] = []
        body = content.body.lower()

        # Tag diversity
        tags = content.tags
        if len(tags) >= 5:
            score += 20
        elif len(tags) >= 3:
            score += 10
        else:
            suggestions.append("建议增加标签数量提升搜索覆盖")

        # Title keywords in body
        title_words = set(content.title)
        body_overlap = sum(1 for w in title_words if w in body)
        if body_overlap > 3:
            score += 15
        else:
            suggestions.append("正文与标题关键词重合度偏低，建议在正文中融入核心关键词")

        # Tags in body content
        tags_in_body = sum(1 for t in tags if t.lower() in body)
        if tags_in_body >= 3:
            score += 15
        elif tags_in_body >= 1:
            score += 8

        return ScoreDimension(
            name="keyword_seo", label="关键词SEO适配",
            weight=0.15, score=min(100, max(0, score)), suggestions=suggestions
        )
