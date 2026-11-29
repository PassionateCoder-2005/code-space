import { useState, useEffect, useCallback } from 'react'
import { useSandbox } from '../context/SandboxContext'
import {
  X, FileCode, Loader2, AlertCircle, Copy, Check, WrapText
} from 'lucide-react'

// Language detection from filename
function getLang(filename) {
  const ext = filename?.split('.').pop()?.toLowerCase()
  const map = {
    js: 'javascript', jsx: 'jsx', ts: 'typescript', tsx: 'tsx',
    css: 'css', scss: 'scss', html: 'html', json: 'json',
    md: 'markdown', py: 'python', sh: 'bash', yml: 'yaml', yaml: 'yaml',
    env: 'bash', dockerfile: 'dockerfile', gitignore: 'bash',
  }
  return map[ext] ?? 'plaintext'
}

// Token-based syntax highlight (no dep)
function tokenize(code, lang) {
  if (!code) return []

  const lines = code.split('\n')

  // Color rules per language group
  const isJS = ['javascript', 'jsx', 'typescript', 'tsx'].includes(lang)
  const isCSS = ['css', 'scss'].includes(lang)
  const isJSON = lang === 'json'

  return lines.map((line, lineIdx) => {
    // We'll return spans for each line
    const tokens = []
    let remaining = line

    // Simple pass: strings, comments, keywords, punctuation
    const patterns = []

    // Comments
    if (isJS) {
      patterns.push({ re: /(\/\/.*$)/, cls: 'text-zinc-500 italic' })
      patterns.push({ re: /(\/\*[\s\S]*?\*\/)/, cls: 'text-zinc-500 italic' })
    }
    if (isCSS) {
      patterns.push({ re: /(\/\*[\s\S]*?\*\/)/, cls: 'text-zinc-500 italic' })
    }
    if (lang === 'bash' || lang === 'dockerfile') {
      patterns.push({ re: /(#.*)$/, cls: 'text-zinc-500 italic' })
    }

    // Strings
    patterns.push({ re: /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)/, cls: 'text-green-400' })

    // Template literal ${…}
    if (isJS) {
      patterns.push({ re: /(\$\{[^}]*\})/, cls: 'text-yellow-300' })
    }

    // Numbers
    patterns.push({ re: /\b(\d+\.?\d*)\b/, cls: 'text-orange-300' })

    // JS/TS keywords
    if (isJS) {
      patterns.push({
        re: /\b(import|export|default|from|const|let|var|function|return|if|else|for|while|class|extends|new|this|async|await|try|catch|throw|typeof|instanceof|in|of|null|undefined|true|false|void|delete|switch|case|break|continue|do|finally|yield|static|super|get|set|type|interface|enum|as|declare|abstract|implements|keyof|readonly)\b/,
        cls: 'text-violet-400',
      })
      // JSX tags
      patterns.push({ re: /(<\/?[A-Z][a-zA-Z0-9]*|<\/?[a-z][a-zA-Z0-9-]*)/, cls: 'text-cyan-400' })
      // Attributes in JSX / props
      patterns.push({ re: /\b([a-zA-Z]+)=/, cls: 'text-yellow-400' })
      // Function calls
      patterns.push({ re: /\b([a-zA-Z_$][a-zA-Z0-9_$]*)\s*(?=\()/, cls: 'text-blue-400' })
    }

    if (isCSS) {
      patterns.push({ re: /([.#:][a-zA-Z_-][a-zA-Z0-9_-]*)/, cls: 'text-cyan-400' })
      patterns.push({ re: /\b([a-z-]+)\s*(?=:)/, cls: 'text-violet-400' })
      patterns.push({ re: /(#[0-9a-fA-F]{3,8})/, cls: 'text-green-400' })
    }

    if (isJSON) {
      patterns.push({ re: /("(?:[^"\\]|\\.)*")(\s*:)/, cls: 'text-cyan-400' })
      patterns.push({ re: /\b(true|false|null)\b/, cls: 'text-orange-400' })
    }

    // Braces, brackets
    patterns.push({ re: /([{}[\]()<>])/, cls: 'text-zinc-300' })

    // Build tokens by scanning line character by character using patterns
    let result = []
    let src = line
    let safety = 0
    while (src.length > 0 && safety++ < 2000) {
      let best = null
      for (const { re, cls } of patterns) {
        const m = src.match(re)
        if (m && m.index !== undefined) {
          if (!best || m.index < best.index || (m.index === best.index && m[0].length > best.len)) {
            best = { index: m.index, text: m[0], cls, len: m[0].length }
          }
        }
      }
      if (!best) {
        result.push({ text: src, cls: 'text-zinc-300' })
        break
      }
      if (best.index > 0) {
        result.push({ text: src.slice(0, best.index), cls: 'text-zinc-300' })
      }
      result.push({ text: best.text, cls: best.cls })
      src = src.slice(best.index + best.len)
    }
    return { lineIdx, tokens: result }
  })
}

function CodeView({ content, lang, wrap }) {
  const lines = tokenize(content, lang)
  const lineCount = lines.length
  const padLen = String(lineCount).length

  return (
    <div className="flex text-xs font-mono leading-5 min-w-0">
      {/* Line numbers */}
      <div
        className="flex-shrink-0 select-none text-right pr-4 text-zinc-600 border-r border-white/5"
        style={{ minWidth: `${padLen * 8 + 24}px` }}
      >
        {lines.map(({ lineIdx }) => (
          <div key={lineIdx} className="px-1 leading-5">
            {lineIdx + 1}
          </div>
        ))}
      </div>
      {/* Code */}
      <div className={`flex-1 pl-4 overflow-x-auto ${wrap ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'}`}>
        {lines.map(({ lineIdx, tokens }) => (
          <div key={lineIdx} className="leading-5 hover:bg-white/[0.02] rounded-sm">
            {tokens.length === 0
              ? <span>&nbsp;</span>
              : tokens.map((t, i) => (
                  <span key={i} className={t.cls}>{t.text}</span>
                ))
            }
          </div>
        ))}
      </div>
    </div>
  )
}

export default function FileViewer({ filePath, onClose }) {
  const { sandbox } = useSandbox()
  const [content, setContent] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [copied, setCopied] = useState(false)
  const [wrap, setWrap] = useState(false)

  const fetchFile = useCallback(async () => {
    if (!sandbox || !filePath) return
    setLoading(true)
    setError(null)
    setContent(null)
    try {
      const url = `${sandbox.agentBaseUrl}/read-files?files=${encodeURIComponent(filePath)}`
      const res = await fetch(url)
      if (!res.ok) throw new Error(`Failed to read file: ${res.statusText}`)
      const data = await res.json()
      // result is an array of { "/path": "content" }
      const entry = data.result?.[0]
      if (!entry) throw new Error('No content returned')
      const fileContent = Object.values(entry)[0]
      setContent(fileContent)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [sandbox, filePath])

  useEffect(() => {
    fetchFile()
  }, [fetchFile])

  const copyToClipboard = () => {
    if (!content) return
    navigator.clipboard.writeText(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const lang = getLang(filePath)
  const filename = filePath?.split('/').pop()
  const lineCount = content?.split('\n').length ?? 0

  return (
    <div className="flex flex-col h-full bg-[#0d0d0d]">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-white/5 bg-zinc-900/80 flex-shrink-0">
        <FileCode size={14} className="text-yellow-400 flex-shrink-0" />

        {/* Breadcrumb */}
        <div className="flex items-center gap-1 text-xs font-mono min-w-0 flex-1">
          {filePath?.split('/').map((segment, i, arr) => (
            <span key={i} className="flex items-center gap-1 min-w-0">
              <span className={i === arr.length - 1 ? 'text-zinc-200 truncate' : 'text-zinc-500 truncate'}>
                {segment}
              </span>
              {i < arr.length - 1 && <span className="text-zinc-700 flex-shrink-0">/</span>}
            </span>
          ))}
        </div>

        {/* Meta */}
        {content && (
          <span className="text-xs text-zinc-600 flex-shrink-0 hidden sm:block">
            {lineCount} lines · {lang}
          </span>
        )}

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={() => setWrap(w => !w)}
            title="Toggle word wrap"
            className={`p-1.5 rounded-lg transition-colors ${
              wrap ? 'bg-violet-600/30 text-violet-400' : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/5'
            }`}
          >
            <WrapText size={13} />
          </button>
          <button
            onClick={copyToClipboard}
            disabled={!content}
            title="Copy"
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-white/5 disabled:opacity-30 transition-colors"
          >
            {copied ? <Check size={13} className="text-green-400" /> : <Copy size={13} />}
          </button>
          <button
            onClick={onClose}
            title="Close"
            className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-900/20 transition-colors"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto" style={{ minHeight: 0 }}>
        {loading && (
          <div className="flex items-center gap-2 justify-center h-full text-zinc-500">
            <Loader2 size={16} className="animate-spin" />
            <span className="text-sm">Loading {filename}…</span>
          </div>
        )}
        {error && (
          <div className="flex flex-col items-center gap-3 justify-center h-full text-zinc-500">
            <AlertCircle size={28} className="text-red-400" />
            <p className="text-sm text-zinc-400">{error}</p>
            <button
              onClick={fetchFile}
              className="text-xs text-violet-400 hover:text-violet-300 underline"
            >
              Retry
            </button>
          </div>
        )}
        {content !== null && !loading && (
          <div className="py-3 overflow-hidden">
            <CodeView content={content} lang={lang} wrap={wrap} />
          </div>
        )}
      </div>
    </div>
  )
}
