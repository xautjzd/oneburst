"""Domain entities for ContentBlast."""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Optional


# ── Enums ──────────────────────────────────────────────────────────────────

class Platform(str, Enum):
    XIAOHONGSHU = "xiaohongshu"
    WEIBO = "weibo"
    X = "x"


class ContentGoal(str, Enum):
    GROWTH = "growth"           # 涨粉
    BRANDING = "branding"       # 品牌曝光
    CONVERSION = "conversion"   # 产品转化
    TRAFFIC = "traffic"         # 活动引流
    ENGAGEMENT = "engagement"   # 互动裂变


class StylePreference(str, Enum):
    EMOTIONAL = "emotional"     # 走心感性
    HUMOROUS = "humorous"       # 幽默搞怪
    PROFESSIONAL = "professional"  # 干货专业
    PASSIONATE = "passionate"   # 激情励志
    WARM = "warm"               # 温暖治愈


class ContentVersion(str, Enum):
    VIRAL = "viral"             # 爆款激进款
    HEARTFELT = "heartfelt"     # 走心情感款
    INFORMATIVE = "informative" # 干货专业款


class LLMModel(str, Enum):
    GPT = "gpt"
    CLAUDE = "claude"
    DEEPSEEK = "deepseek"
    QWEN = "qwen"
    KIMI = "kimi"
    GLM = "glm"


class AnalysisStrength(str, Enum):
    LOW = "low"       # 仅参考框架
    MEDIUM = "medium" # 结构借鉴
    HIGH = "high"     # 深度模仿风格


class ScoreGrade(str, Enum):
    S = "S"  # 90+
    A = "A"  # 75-89
    B = "B"  # 60-74
    C = "C"  # <60

    @classmethod
    def from_score(cls, score: int) -> ScoreGrade:
        if score >= 90:
            return cls.S
        if score >= 75:
            return cls.A
        if score >= 60:
            return cls.B
        return cls.C


# ── Platform Config ────────────────────────────────────────────────────────

PLATFORM_CONFIG: dict[Platform, dict] = {
    Platform.XIAOHONGSHU: {
        "name": "小红书",
        "max_chars": 1000,
        "tag_count": (15, 20),
        "title_max": 20,
    },
    Platform.WEIBO: {
        "name": "微博",
        "max_chars": 2000,
        "tag_count": (3, 8),
        "title_max": 50,
    },
    Platform.X: {
        "name": "X (Twitter)",
        "max_chars": 280,
        "tag_count": (2, 3),
        "title_max": None,
    },
}


# ── LLM Model Info ─────────────────────────────────────────────────────────

@dataclass(frozen=True)
class LLMModelInfo:
    model: LLMModel
    display_name: str
    provider: str
    recommended_for: str
    advantage: str

LLM_MODEL_INFO: dict[LLMModel, LLMModelInfo] = {
    LLMModel.GPT: LLMModelInfo(
        model=LLMModel.GPT,
        display_name="GPT-5.3",
        provider="OpenAI",
        recommended_for="英文X平台内容、高创意要求",
        advantage="英文表达最优，创意写作能力强",
    ),
    LLMModel.CLAUDE: LLMModelInfo(
        model=LLMModel.CLAUDE,
        display_name="Claude 4.6",
        provider="Anthropic",
        recommended_for="走心长文、情感类内容",
        advantage="文风细腻，逻辑严谨，中文语感佳",
    ),
    LLMModel.DEEPSEEK: LLMModelInfo(
        model=LLMModel.DEEPSEEK,
        display_name="DeepSeek 3.2",
        provider="DeepSeek",
        recommended_for="干货/知识类、性价比优先",
        advantage="推理能力强，中文语义理解深",
    ),
    LLMModel.QWEN: LLMModelInfo(
        model=LLMModel.QWEN,
        display_name="Qwen 3.5",
        provider="阿里云",
        recommended_for="电商/营销类内容",
        advantage="商业文案好，阿里生态数据优势",
    ),
    LLMModel.KIMI: LLMModelInfo(
        model=LLMModel.KIMI,
        display_name="Kimi 2.5",
        provider="月之暗面",
        recommended_for="长文综合创作、多轮迭代",
        advantage="超长上下文，适合参考内容解析",
    ),
    LLMModel.GLM: LLMModelInfo(
        model=LLMModel.GLM,
        display_name="GLM-5",
        provider="智谱AI",
        recommended_for="低延迟场景、成本敏感用户",
        advantage="响应快，成本低，中文基础能力强",
    ),
}


# ── Request / Response Entities ────────────────────────────────────────────

@dataclass
class GenerationRequest:
    topic: str
    goal: ContentGoal
    platforms: list[Platform]
    audience: str = ""
    selling_points: list[str] = field(default_factory=list)
    llm_model: Optional[LLMModel] = None  # None = auto recommend
    reference_text: Optional[str] = None
    analysis_strength: AnalysisStrength = AnalysisStrength.MEDIUM


@dataclass
class LLMRequest:
    system_prompt: str
    user_prompt: str
    max_tokens: int = 4096
    temperature: float = 0.8


@dataclass(frozen=True)
class LLMResponse:
    content: str
    model: LLMModel
    model_name: str
    input_tokens: int = 0
    output_tokens: int = 0
    latency_ms: int = 0


@dataclass
class GeneratedContent:
    platform: Platform
    version: ContentVersion
    title: str
    body: str
    tags: list[str] = field(default_factory=list)
    cta: str = ""
    model_used: Optional[LLMModel] = None


@dataclass(frozen=True)
class ScoreDimension:
    name: str
    label: str
    weight: float
    score: int
    suggestions: list[str] = field(default_factory=list)


@dataclass
class QualityScore:
    dimensions: list[ScoreDimension]
    total: int = 0
    grade: ScoreGrade = ScoreGrade.C

    def __post_init__(self):
        if self.dimensions and self.total == 0:
            self.total = round(sum(d.weight * d.score for d in self.dimensions))
            self.grade = ScoreGrade.from_score(self.total)


@dataclass
class ViralStructureCard:
    title_structure: str = ""       # 标题结构模式
    opening_hook: str = ""          # 开篇Hook类型
    content_rhythm: str = ""        # 内容节奏
    emotion_curve: str = ""         # 情绪曲线
    cta_pattern: str = ""           # CTA模式
    tag_strategy: str = ""          # 标签策略
    platform_tone: str = ""         # 平台语态
    summary: str = ""               # 综合分析摘要


@dataclass
class GenerationResult:
    """Result for a single platform + version combination."""
    content: GeneratedContent
    score: QualityScore


@dataclass
class HistoryRecord:
    id: str
    request: GenerationRequest
    results: list[GenerationResult] = field(default_factory=list)
    created_at: str = ""
