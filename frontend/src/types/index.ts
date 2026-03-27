// Types mirroring backend schemas

export type Platform = 'xiaohongshu' | 'weibo' | 'x'
export type ContentGoal = 'growth' | 'branding' | 'conversion' | 'traffic' | 'engagement'
export type ContentVersion = 'viral' | 'heartfelt' | 'informative'
export type LLMModel = 'gpt' | 'claude' | 'deepseek' | 'qwen' | 'kimi' | 'glm'
export type AnalysisStrength = 'low' | 'medium' | 'high'
export type ScoreGrade = 'S' | 'A' | 'B' | 'C'

export interface GenerationRequest {
  topic: string
  goal: ContentGoal
  platforms: Platform[]
  audience: string
  selling_points: string[]
  llm_model: LLMModel | null
  reference_text: string | null
  analysis_strength: AnalysisStrength
}

export interface GenerationStartResponse {
  task_id: string
  platforms: string[]
  versions: string[]
  model: string
}

export interface GeneratedContent {
  title: string
  body: string
  tags: string[]
  cta: string
  model_used: string | null
}

export interface ScoreDimension {
  name: string
  label: string
  weight: number
  score: number
  suggestions: string[]
}

export interface QualityScore {
  total: number
  grade: ScoreGrade
  dimensions: ScoreDimension[]
}

export interface ViralStructureCard {
  title_structure: string
  opening_hook: string
  content_rhythm: string
  emotion_curve: string
  cta_pattern: string
  tag_strategy: string
  platform_tone: string
  summary: string
}

export interface ModelInfo {
  id: LLMModel
  display_name: string
  provider: string
  recommended_for: string
  advantage: string
  available: boolean
}

export interface ContentCompleteData {
  platform: Platform
  version: ContentVersion
  content: GeneratedContent
  score: QualityScore
}

export interface TitleData {
  platform: Platform
  version: ContentVersion
  text: string
}

export interface BodyData {
  platform: Platform
  version: ContentVersion
  delta: string
}

export interface TagsData {
  platform: Platform
  version: ContentVersion
  text: string
}

export interface CtaData {
  platform: Platform
  version: ContentVersion
  text: string
}

export interface ChunkData {
  platform: Platform
  version: ContentVersion
  delta: string
}

export interface ProgressData {
  platform: Platform
  version: ContentVersion
  status: string
  model: string
}

export const PLATFORM_LABELS: Record<Platform, string> = {
  xiaohongshu: '小红书',
  weibo: '微博',
  x: 'X (Twitter)',
}

export const GOAL_LABELS: Record<ContentGoal, string> = {
  growth: '涨粉',
  branding: '品牌曝光',
  conversion: '产品转化',
  traffic: '活动引流',
  engagement: '互动裂变',
}

export const VERSION_LABELS: Record<ContentVersion, string> = {
  viral: '爆款激进',
  heartfelt: '走心情感',
  informative: '干货专业',
}

export const GRADE_COLORS: Record<ScoreGrade, string> = {
  S: '#22c55e',
  A: '#3b82f6',
  B: '#f59e0b',
  C: '#ef4444',
}
