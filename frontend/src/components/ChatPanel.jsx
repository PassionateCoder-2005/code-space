import { useState, useRef, useEffect } from 'react'
import { useSandbox } from '../context/SandboxContext'
import { Send, Bot, User, Loader2, ChevronDown } from 'lucide-react'

function Message({ msg }) {
  const isUser = msg.role === 'user'
  const isSystem = msg.role === 'system'

  if (isSystem) {
    return (
      <div className="text-xs text-zinc-500 text-center py-1 px-3 bg-zinc-800/50 rounded-lg mx-auto max-w-xs">
        {msg.content}
      </div>
    )
  }

  return (
    <div className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div
        className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center ${
          isUser ? 'bg-violet-600' : 'bg-zinc-700'
        }`}
      >
        {isUser ? <User size={14} /> : <Bot size={14} className="text-violet-300" />}
      </div>
      <div
        className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
          isUser
            ? 'bg-violet-600 text-white rounded-tr-sm'
            : 'bg-zinc-800 text-zinc-200 rounded-tl-sm'
        }`}
      >
        {msg.content}
        {msg.streaming && <span className="inline-block w-1.5 h-3.5 bg-violet-400 ml-1 animate-pulse rounded-sm" />}
      </div>
    </div>
  )
}

function SSELog({ logs }) {
  const ref = useRef(null)
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight
  }, [logs])

  if (!logs.length) return null
  return (
    <div ref={ref} className="bg-black/40 border border-white/5 rounded-lg p-2 max-h-28 overflow-y-auto text-xs font-mono text-zinc-400 space-y-0.5">
      {logs.map((l, i) => (
        <div key={i} className="text-green-400/80">{l}</div>
      ))}
    </div>
  )
}

export default function ChatPanel() {
  const { sandbox } = useSandbox()
  const [messages, setMessages] = useState([
    { role: 'system', content: `Sandbox ready · ${sandbox?.sandboxId?.slice(0, 8)}…` },
    { role: 'assistant', content: 'Hi! Describe the frontend you want to build and I\'ll generate it for you.' },
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sseLogs, setSseLogs] = useState([])
  const bottomRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async () => {
    const prompt = input.trim()
    if (!prompt || isLoading) return

    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: prompt }])
    setIsLoading(true)
    setSseLogs([])

    // Add placeholder AI message
    const aiMsgId = Date.now()
    setMessages(prev => [...prev, { role: 'assistant', content: '', streaming: true, id: aiMsgId }])

    try {
      const response = await fetch('/api/ai/invoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, projectId: sandbox.sandboxId }),
      })

      if (!response.ok) throw new Error(`AI invoke failed: ${response.statusText}`)

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let accumulatedLog = ''

      setSseLogs(prev => [...prev, `Connected to http://localhost/api/ai/invoke`])

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        accumulatedLog += chunk

        // Parse SSE lines
        const lines = chunk.split('\n')
        for (const line of lines) {
          const trimmed = line.replace(/^data:\s*/, '').trim()
          if (trimmed && trimmed !== '[DONE]') {
            setSseLogs(prev => [...prev, trimmed])
          }
        }
      }

      // Once streaming ends, replace placeholder with final message
      setMessages(prev =>
        prev.map(m =>
          m.id === aiMsgId
            ? { role: 'assistant', content: 'Done! Your sandbox has been updated. Check the preview →', streaming: false }
            : m
        )
      )
    } catch (err) {
      setMessages(prev =>
        prev.map(m =>
          m.id === aiMsgId
            ? { role: 'assistant', content: `Error: ${err.message}`, streaming: false }
            : m
        )
      )
    } finally {
      setIsLoading(false)
      setSseLogs([])
      textareaRef.current?.focus()
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="flex flex-col h-full bg-[#111111]">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-zinc-900/80">
        <Bot size={15} className="text-violet-400" />
        <span className="text-sm font-medium text-zinc-200">AI Assistant</span>
        <span className="ml-auto text-xs text-zinc-500 font-mono">{sandbox?.sandboxId?.slice(0, 8)}…</span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-thin scrollbar-track-transparent scrollbar-thumb-zinc-700">
        {messages.map((msg, i) => (
          <Message key={i} msg={msg} />
        ))}
        {sseLogs.length > 0 && <SSELog logs={sseLogs} />}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-3 pb-3 pt-2 border-t border-white/5">
        <div className="flex items-end gap-2 bg-zinc-800 border border-white/10 rounded-xl p-2 focus-within:border-violet-500/50 transition-colors">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe the UI you want…"
            rows={1}
            className="flex-1 bg-transparent resize-none text-sm text-zinc-200 placeholder-zinc-500 outline-none py-1 px-1 max-h-32 overflow-y-auto leading-relaxed"
            style={{ scrollbarWidth: 'thin' }}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            className="flex-shrink-0 p-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors"
          >
            {isLoading ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
          </button>
        </div>
        <p className="text-xs text-zinc-600 mt-1.5 px-1">Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  )
}
