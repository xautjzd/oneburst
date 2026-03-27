import { create } from 'zustand'
import type { ViralStructureCard, AnalysisStrength } from '../types'

interface ReferenceState {
  text: string
  strength: AnalysisStrength
  isAnalyzing: boolean
  card: ViralStructureCard | null

  setText: (text: string) => void
  setStrength: (s: AnalysisStrength) => void
  setAnalyzing: (v: boolean) => void
  setCard: (card: ViralStructureCard | null) => void
  reset: () => void
}

export const useReferenceStore = create<ReferenceState>((set) => ({
  text: '',
  strength: 'medium',
  isAnalyzing: false,
  card: null,

  setText: (text) => set({ text }),
  setStrength: (strength) => set({ strength }),
  setAnalyzing: (v) => set({ isAnalyzing: v }),
  setCard: (card) => set({ card }),
  reset: () => set({ text: '', strength: 'medium', isAnalyzing: false, card: null }),
}))
