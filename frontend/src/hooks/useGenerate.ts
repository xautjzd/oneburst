import { useCallback } from 'react'
import { apiPost } from '../api/client'
import { connectSSE } from '../api/sse'
import { useGenerationStore } from '../stores/generationStore'
import type {
  GenerationStartResponse,
  TitleData,
  BodyData,
  TagsData,
  CtaData,
  ContentCompleteData,
} from '../types'

export function useGenerate() {
  const {
    form,
    isGenerating,
    setGenerating,
    setTaskId,
    setProgress,
    setTitle,
    appendBody,
    setTags,
    setCta,
    setContentComplete,
    setAllComplete,
    setExpectedCompletions,
    incrementCompletedCount,
    clearResults,
  } = useGenerationStore()

  const generate = useCallback(async () => {
    if (!form.topic || !form.goal || form.platforms.length === 0) return

    clearResults()
    setGenerating(true)

    let timeoutId: ReturnType<typeof setTimeout> | null = null

    try {
      const resp = await apiPost<GenerationStartResponse>('/generate', {
        topic: form.topic,
        goal: form.goal,
        platforms: form.platforms,
        audience: form.audience,
        selling_points: form.sellingPoints,
        llm_model: form.llmModel,
        reference_text: form.referenceText || null,
        analysis_strength: form.analysisStrength,
      })

      setTaskId(resp.task_id)
      const expectedCount = resp.platforms.length * (resp.versions?.length || 1)
      setExpectedCompletions(expectedCount)

      timeoutId = setTimeout(() => {
        console.warn('SSE timeout: forcing isGenerating to false')
        setGenerating(false)
      }, 120000)

      connectSSE(`/api/generate/stream/${resp.task_id}`, {
        onProgress: (data) => {
          const d = data as unknown as { platform: string; version: string; status: string }
          setProgress(d.platform, d.version, d.status)
        },
        onTitle: (data) => {
          const d = data as unknown as TitleData
          setTitle(d.platform, d.version, d.text)
        },
        onBody: (data) => {
          const d = data as unknown as BodyData
          appendBody(d.platform, d.version, d.delta)
        },
        onTags: (data) => {
          const d = data as unknown as TagsData
          setTags(d.platform, d.version, d.text)
        },
        onCta: (data) => {
          const d = data as unknown as CtaData
          setCta(d.platform, d.version, d.text)
        },
        onContentComplete: (data) => {
          const d = data as unknown as ContentCompleteData
          setContentComplete(
            d.platform,
            d.version,
            d.content,
            d.score
          )
          incrementCompletedCount()
        },
        onAllComplete: () => {
          if (timeoutId) clearTimeout(timeoutId)
          setAllComplete()
        },
        onError: (data) => {
          console.error('Generation error:', data)
          if (timeoutId) clearTimeout(timeoutId)
          setGenerating(false)
        },
      })
    } catch (err) {
      console.error('Failed to start generation:', err)
      if (timeoutId) clearTimeout(timeoutId)
      setGenerating(false)
    }
  }, [form])

  return { generate, isGenerating }
}
