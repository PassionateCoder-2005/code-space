import { useState } from 'react'
import { useSandbox } from '../context/SandboxContext'
import { RefreshCw, ExternalLink, Eye, AlertCircle } from 'lucide-react'

export default function PreviewPanel() {
  const { sandbox } = useSandbox()
  const [key, setKey] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)

  const refresh = () => {
    setLoaded(false)
    setError(false)
    setKey(k => k + 1)
  }

  if (!sandbox) return null

  return (
    <div className="flex flex-col h-full bg-[#0d0d0d]">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-white/5 bg-zinc-900/80 flex-shrink-0">
        <Eye size={15} className="text-cyan-400" />
        <span className="text-sm font-medium text-zinc-200">Preview</span>

        {/* URL bar */}
        <div className="flex-1 mx-2 flex items-center bg-zinc-800 border border-white/10 rounded-lg px-3 py-1 gap-2 min-w-0">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 flex-shrink-0" />
          <span className="text-xs text-zinc-400 font-mono truncate">{sandbox.previewUrl}</span>
        </div>

        <button
          onClick={refresh}
          className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white transition-colors"
          title="Refresh"
        >
          <RefreshCw size={14} className={!loaded ? 'animate-spin' : ''} />
        </button>
        <a
          href={sandbox.previewUrl}
          target="_blank"
          rel="noreferrer"
          className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-white transition-colors"
          title="Open in new tab"
        >
          <ExternalLink size={14} />
        </a>
      </div>

      {/* iframe */}
      <div className="flex-1 relative bg-zinc-900 overflow-hidden" style={{ minHeight: 0 }}>
        {!loaded && !error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-zinc-500">
            <div className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
            <span className="text-sm">Loading preview…</span>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-zinc-500">
            <AlertCircle size={32} className="text-red-400" />
            <span className="text-sm text-zinc-400">Preview failed to load</span>
            <button
              onClick={refresh}
              className="text-xs text-violet-400 hover:text-violet-300 underline"
            >
              Try again
            </button>
          </div>
        )}
        <iframe
          key={key}
          src={sandbox.previewUrl}
          title="Sandbox Preview"
          className="w-full h-full border-0"
          style={{ display: loaded && !error ? 'block' : 'none' }}
          onLoad={() => setLoaded(true)}
          onError={() => { setError(true); setLoaded(false) }}
          sandbox="allow-scripts allow-same-origin allow-forms allow-modals allow-popups"
        />
      </div>
    </div>
  )
}
