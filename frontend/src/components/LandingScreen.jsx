import { useSandbox } from '../context/SandboxContext'
import { Boxes, Zap, Terminal, Eye, MessageSquare, Loader2 } from 'lucide-react'

export default function LandingScreen() {
  const { createSandbox, isCreating, error } = useSandbox()

  return (
    <div className="min-h-screen bg-[#0d0d0d] flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* Background grid */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Glow blobs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-violet-600/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/15 rounded-full blur-[120px] pointer-events-none" />

      {/* Logo / badge */}
      <div className="relative z-10 flex flex-col items-center gap-6 text-center">
        <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5 text-xs text-zinc-400 tracking-widest uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          AI Sandbox
        </div>

        <h1 className="text-5xl sm:text-6xl font-bold text-white leading-tight">
          Build with{' '}
          <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">
            AI
          </span>
          <br />in seconds
        </h1>

        <p className="max-w-md text-zinc-400 text-lg">
          Spin up an isolated sandbox, describe your app, and watch the AI write, preview, and
          deploy it — live.
        </p>

        {/* Features */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-2">
          {[
            { icon: MessageSquare, label: 'AI Chat' },
            { icon: Terminal, label: 'Terminal' },
            { icon: Eye, label: 'Live Preview' },
            { icon: Boxes, label: 'File Manager' },
          ].map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex flex-col items-center gap-1.5 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-zinc-300 text-xs"
            >
              <Icon size={18} className="text-violet-400" />
              {label}
            </div>
          ))}
        </div>

        {/* CTA */}
        <button
          onClick={createSandbox}
          disabled={isCreating}
          className="mt-2 group relative flex items-center gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-base px-8 py-3.5 rounded-xl shadow-lg shadow-violet-900/40 transition-all duration-200 hover:scale-105 active:scale-95"
        >
          {isCreating ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Creating sandbox…
            </>
          ) : (
            <>
              <Zap size={18} className="group-hover:animate-bounce" />
              Start Sandbox
            </>
          )}
        </button>

        {error && (
          <p className="mt-2 text-red-400 text-sm bg-red-900/20 border border-red-700/30 rounded-lg px-4 py-2">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
