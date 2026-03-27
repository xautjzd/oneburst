import { useCallback } from 'react'
import { apiPost } from '../api/client'
import { useReferenceStore } from '../stores/referenceStore'
import type { ViralStructureCard } from '../types'

export function useAnalyzeReference() {
  const { text, strength, isAnalyzing, setAnalyzing, setCard } = useReferenceStore()

  const analyze = useCallback(async () => {
    if (!text.trim() || text.trim().length < 10) return
    setAnalyzing(true)
    try {
      const card = await apiPost<ViralStructureCard>('/reference/analyze', {
        text,
        strength,
      })
      setCard(card)
    } catch (err) {
      console.error('Reference analysis failed:', err)
    } finally {
      setAnalyzing(false)
    }
  }, [text, strength])

  return { analyze, isAnalyzing }
}
