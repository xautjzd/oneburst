type SSEHandler = {
  onTitle?: (data: Record<string, unknown>) => void
  onBody?: (data: Record<string, unknown>) => void
  onTags?: (data: Record<string, unknown>) => void
  onCta?: (data: Record<string, unknown>) => void
  onContentComplete?: (data: Record<string, unknown>) => void
  onAllComplete?: (data: Record<string, unknown>) => void
  onProgress?: (data: Record<string, unknown>) => void
  onError?: (data: Record<string, unknown>) => void
}

export function connectSSE(url: string, handlers: SSEHandler): () => void {
  const eventSource = new EventSource(url)

  eventSource.addEventListener('title', (e) => {
    handlers.onTitle?.(JSON.parse(e.data))
  })

  eventSource.addEventListener('body', (e) => {
    handlers.onBody?.(JSON.parse(e.data))
  })

  eventSource.addEventListener('tags', (e) => {
    handlers.onTags?.(JSON.parse(e.data))
  })

  eventSource.addEventListener('cta', (e) => {
    handlers.onCta?.(JSON.parse(e.data))
  })

  eventSource.addEventListener('content_complete', (e) => {
    handlers.onContentComplete?.(JSON.parse(e.data))
  })

  eventSource.addEventListener('all_complete', (e) => {
    handlers.onAllComplete?.(JSON.parse(e.data))
    eventSource.close()
  })

  eventSource.addEventListener('progress', (e) => {
    handlers.onProgress?.(JSON.parse(e.data))
  })

  eventSource.addEventListener('error', (e) => {
    if (e instanceof MessageEvent) {
      handlers.onError?.(JSON.parse(e.data))
    }
  })

  eventSource.onerror = (e) => {
    console.error('SSE connection error:', e)
    eventSource.close()
    handlers.onError?.({ error: 'SSE connection closed' })
  }

  return () => eventSource.close()
}
