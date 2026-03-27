import { create } from 'zustand'
import type {
  Platform,
  ContentGoal,
  LLMModel,
  GeneratedContent,
  QualityScore,
  AnalysisStrength,
} from '../types'

interface GenerationForm {
  topic: string
  goal: ContentGoal | null
  platforms: Platform[]
  audience: string
  sellingPoints: string[]
  llmModel: LLMModel | null
  referenceText: string
  analysisStrength: AnalysisStrength
}

interface StreamingContent {
  title: string
  body: string
  tags: string
  cta: string
}

interface ContentResult {
  content: GeneratedContent
  score: QualityScore
  streaming: StreamingContent
}

interface GenerationState {
  form: GenerationForm
  isGenerating: boolean
  taskId: string | null
  results: Record<string, Record<string, ContentResult | null>>
  progress: Record<string, Record<string, string>>
  expectedCompletions: number
  completedCount: number

  updateForm: (partial: Partial<GenerationForm>) => void
  resetForm: () => void
  addSellingPoint: (point: string) => void
  removeSellingPoint: (index: number) => void
  setGenerating: (v: boolean) => void
  setTaskId: (id: string | null) => void
  setExpectedCompletions: (count: number) => void
  incrementCompletedCount: () => void
  setProgress: (platform: string, version: string, status: string) => void
  setTitle: (platform: string, version: string, title: string) => void
  appendBody: (platform: string, version: string, delta: string) => void
  setTags: (platform: string, version: string, tags: string) => void
  setCta: (platform: string, version: string, cta: string) => void
  setContentComplete: (
    platform: string,
    version: string,
    content: GeneratedContent,
    score: QualityScore
  ) => void
  setAllComplete: () => void
  clearResults: () => void
}

const defaultForm: GenerationForm = {
  topic: '',
  goal: null,
  platforms: [],
  audience: '',
  sellingPoints: [],
  llmModel: null,
  referenceText: '',
  analysisStrength: 'medium',
}

export const useGenerationStore = create<GenerationState>((set) => ({
  form: { ...defaultForm },
  isGenerating: false,
  taskId: null,
  results: {},
  progress: {},
  expectedCompletions: 0,
  completedCount: 0,

  updateForm: (partial) =>
    set((s) => ({ form: { ...s.form, ...partial } })),

  resetForm: () =>
    set({ form: { ...defaultForm }, results: {}, progress: {}, taskId: null, expectedCompletions: 0, completedCount: 0 }),

  addSellingPoint: (point) =>
    set((s) => ({
      form: {
        ...s.form,
        sellingPoints:
          s.form.sellingPoints.length < 5
            ? [...s.form.sellingPoints, point]
            : s.form.sellingPoints,
      },
    })),

  removeSellingPoint: (index) =>
    set((s) => ({
      form: {
        ...s.form,
        sellingPoints: s.form.sellingPoints.filter((_, i) => i !== index),
      },
    })),

  setGenerating: (v) => set({ isGenerating: v }),
  setTaskId: (id) => set({ taskId: id }),
  setExpectedCompletions: (count) => set({ expectedCompletions: count, completedCount: 0 }),
  incrementCompletedCount: () =>
    set((s) => {
      const newCount = s.completedCount + 1
      if (s.expectedCompletions > 0 && newCount >= s.expectedCompletions) {
        return { completedCount: newCount, isGenerating: false }
      }
      return { completedCount: newCount }
    }),

  setProgress: (platform, version, status) =>
    set((s) => ({
      progress: {
        ...s.progress,
        [platform]: { ...s.progress[platform], [version]: status },
      },
    })),

  setTitle: (platform, version, title) =>
    set((s) => {
      const existing = s.results[platform]?.[version]
      return {
        results: {
          ...s.results,
          [platform]: {
            ...s.results[platform],
            [version]: {
              content: existing?.content || { title: '', body: '', tags: [], cta: '', model_used: null },
              score: existing?.score || { total: 0, grade: 'C' as const, dimensions: [] },
              streaming: {
                title,
                body: existing?.streaming?.body || '',
                tags: existing?.streaming?.tags || '',
                cta: existing?.streaming?.cta || '',
              },
            },
          },
        },
      }
    }),

  appendBody: (platform, version, delta) =>
    set((s) => {
      const existing = s.results[platform]?.[version]
      const body = (existing?.streaming?.body || '') + delta
      return {
        results: {
          ...s.results,
          [platform]: {
            ...s.results[platform],
            [version]: {
              content: existing?.content || { title: '', body: '', tags: [], cta: '', model_used: null },
              score: existing?.score || { total: 0, grade: 'C' as const, dimensions: [] },
              streaming: {
                title: existing?.streaming?.title || '',
                body,
                tags: existing?.streaming?.tags || '',
                cta: existing?.streaming?.cta || '',
              },
            },
          },
        },
      }
    }),

  setTags: (platform, version, tags) =>
    set((s) => {
      const existing = s.results[platform]?.[version]
      return {
        results: {
          ...s.results,
          [platform]: {
            ...s.results[platform],
            [version]: {
              content: existing?.content || { title: '', body: '', tags: [], cta: '', model_used: null },
              score: existing?.score || { total: 0, grade: 'C' as const, dimensions: [] },
              streaming: {
                title: existing?.streaming?.title || '',
                body: existing?.streaming?.body || '',
                tags,
                cta: existing?.streaming?.cta || '',
              },
            },
          },
        },
      }
    }),

  setCta: (platform, version, cta) =>
    set((s) => {
      const existing = s.results[platform]?.[version]
      return {
        results: {
          ...s.results,
          [platform]: {
            ...s.results[platform],
            [version]: {
              content: existing?.content || { title: '', body: '', tags: [], cta: '', model_used: null },
              score: existing?.score || { total: 0, grade: 'C' as const, dimensions: [] },
              streaming: {
                title: existing?.streaming?.title || '',
                body: existing?.streaming?.body || '',
                tags: existing?.streaming?.tags || '',
                cta,
              },
            },
          },
        },
      }
    }),

  setContentComplete: (platform, version, content, score) =>
    set((s) => ({
      results: {
        ...s.results,
        [platform]: {
          ...s.results[platform],
          [version]: {
            content,
            score,
            streaming: {
              title: '',
              body: '',
              tags: '',
              cta: '',
            },
          },
        },
      },
    })),

  setAllComplete: () => set({ isGenerating: false }),

  clearResults: () => set({ results: {}, progress: {} }),
}))
