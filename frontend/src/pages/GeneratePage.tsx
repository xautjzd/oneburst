import { useState, useCallback, useEffect, useRef } from 'react'
import { GenerationForm } from '../components/input/GenerationForm'
import { ReferencePanel } from '../components/reference/ReferencePanel'
import { ResultsPanel } from '../components/generation/ResultsPanel'
import { ContentEditor } from '../components/editor/ContentEditor'

const PANEL_MIN_WIDTH = 320
const PANEL_MAX_WIDTH = 700

export function GeneratePage() {
  const [panelWidth, setPanelWidth] = useState(440)
  const [isDragging, setIsDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging || !containerRef.current) return
    
    const containerRect = containerRef.current.getBoundingClientRect()
    const newWidth = e.clientX - containerRect.left
    const clampedWidth = Math.max(PANEL_MIN_WIDTH, Math.min(PANEL_MAX_WIDTH, newWidth))
    setPanelWidth(clampedWidth)
  }, [isDragging])

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = 'col-resize'
      document.body.style.userSelect = 'none'
    } else {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [isDragging, handleMouseMove, handleMouseUp])

  return (
    <>
      <div className="flex h-full" ref={containerRef}>
        {/* Left: Input Panel */}
        <div
          className="shrink-0 flex flex-col overflow-hidden"
          style={{
            width: panelWidth,
            background: 'var(--bg-surface)',
            borderRight: '1px solid var(--border)',
          }}
        >
          {/* Panel Header */}
          <div style={{ padding: 'var(--space-8) var(--space-8) var(--space-6)', borderBottom: '1px solid var(--border-light)' }}>
            <h2 style={{ fontSize: 'var(--text-page-title)', fontWeight: 700, color: 'var(--neutral-900)', lineHeight: 1.2 }}>
              新建内容
            </h2>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-400)', marginTop: 'var(--space-2)' }}>
              填写基本信息，AI 为你生成多平台适配的爆款内容
            </p>
          </div>

          {/* Scrollable form */}
          <div className="flex-1 overflow-y-auto scrollbar-hide">
            <div style={{ padding: 'var(--space-8)' }}>
              <GenerationForm />

              {/* Divider */}
              <div style={{ borderTop: '1px solid var(--border-light)', margin: 'var(--space-10) 0' }} />

              <ReferencePanel />
            </div>
          </div>
        </div>

        {/* Resizable Divider */}
        <div
          className="shrink-0 w-1 cursor-col-resize relative group"
          style={{
            background: isDragging ? 'var(--primary-200)' : 'transparent',
            transition: isDragging ? 'none' : 'background 0.15s',
          }}
          onMouseDown={handleMouseDown}
        >
          <div
            className="absolute inset-y-0 -left-1 -right-1 group-hover:bg-primary-100"
            style={{ zIndex: 5 }}
          />
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-12 rounded-full"
            style={{
              background: isDragging ? 'var(--primary-400)' : 'var(--neutral-300)',
              transition: isDragging ? 'none' : 'background 0.15s',
            }}
          />
        </div>

        {/* Right: Results Panel */}
        <div className="flex-1 overflow-y-auto scrollbar-hide" style={{ background: 'var(--bg-page)' }}>
          <div style={{ padding: 'var(--space-8)' }}>
            <ResultsPanel />
          </div>
        </div>
      </div>

      <ContentEditor />
    </>
  )
}
