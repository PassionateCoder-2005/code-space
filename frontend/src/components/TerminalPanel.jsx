import { useEffect, useRef } from 'react'
import { useSandbox } from '../context/SandboxContext'
import { Terminal as TerminalIcon } from 'lucide-react'

export default function TerminalPanel() {
  const { sandbox } = useSandbox()
  const termRef = useRef(null)
  const xtermRef = useRef(null)
  const fitAddonRef = useRef(null)
  const socketRef = useRef(null)
  const isInitialized = useRef(false)

  useEffect(() => {
    if (!sandbox || isInitialized.current) return
    isInitialized.current = true

    let term, fitAddon, socket

    async function init() {
      const { Terminal } = await import('@xterm/xterm')
      const { FitAddon } = await import('@xterm/addon-fit')
      const { io } = await import('socket.io-client')

      // Init xterm
      term = new Terminal({
        theme: {
          background: '#0d0d0d',
          foreground: '#e4e4e7',
          cursor: '#a78bfa',
          cursorAccent: '#0d0d0d',
          selectionBackground: '#7c3aed40',
          black: '#18181b',
          red: '#f87171',
          green: '#4ade80',
          yellow: '#facc15',
          blue: '#818cf8',
          magenta: '#c084fc',
          cyan: '#22d3ee',
          white: '#d4d4d8',
          brightBlack: '#3f3f46',
          brightRed: '#fca5a5',
          brightGreen: '#86efac',
          brightYellow: '#fde68a',
          brightBlue: '#a5b4fc',
          brightMagenta: '#d8b4fe',
          brightCyan: '#67e8f9',
          brightWhite: '#f4f4f5',
        },
        fontFamily: '"Cascadia Code", "Fira Code", "JetBrains Mono", Menlo, monospace',
        fontSize: 13,
        lineHeight: 1.5,
        cursorBlink: true,
        cursorStyle: 'block',
        allowTransparency: true,
        scrollback: 1000,
      })

      fitAddon = new FitAddon()
      term.loadAddon(fitAddon)

      if (termRef.current) {
        term.open(termRef.current)
        fitAddon.fit()
      }

      xtermRef.current = term
      fitAddonRef.current = fitAddon

      term.writeln('\x1b[1;35m╔══════════════════════════════════╗\x1b[0m')
      term.writeln('\x1b[1;35m║   AI Sandbox Terminal  🚀         ║\x1b[0m')
      term.writeln('\x1b[1;35m╚══════════════════════════════════╝\x1b[0m')
      term.writeln(`\x1b[2mConnecting to \x1b[36m${sandbox.socketUrl}\x1b[0m`)
      term.writeln('')

      // Connect socket.io
      try {
        socket = io(sandbox.socketUrl, {
          transports: ['websocket'],
          reconnectionAttempts: 5,
        })
        socketRef.current = socket

        socket.on('connect', () => {
          term.writeln(`\x1b[32m✓ Connected\x1b[0m \x1b[2m(${socket.id})\x1b[0m`)
          term.writeln('')
          term.write('\x1b[36m$\x1b[0m ')
        })

        socket.on('terminal-output', (data) => {
          term.write(typeof data === 'string' ? data : data.toString())
        })

        socket.on('disconnect', () => {
          term.writeln('\n\x1b[33m⚠ Disconnected from terminal\x1b[0m')
        })

        socket.on('connect_error', (err) => {
          term.writeln(`\x1b[31m✗ Connection error: ${err.message}\x1b[0m`)
        })
      } catch (err) {
        term.writeln(`\x1b[31m✗ Socket error: ${err.message}\x1b[0m`)
      }

      // Handle terminal input
      term.onData((data) => {
        if (socketRef.current?.connected) {
          socketRef.current.emit('terminal-input', data)
        }
      })

      // Fit on resize
      const ro = new ResizeObserver(() => {
        try { fitAddon.fit() } catch {}
      })
      if (termRef.current) ro.observe(termRef.current)
    }

    init()

    return () => {
      socketRef.current?.disconnect()
      xtermRef.current?.dispose()
      isInitialized.current = false
    }
  }, [sandbox])

  if (!sandbox) return null

  return (
    <div className="flex flex-col h-full bg-[#0d0d0d]">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-zinc-900/80 flex-shrink-0">
        <TerminalIcon size={15} className="text-green-400" />
        <span className="text-sm font-medium text-zinc-200">Terminal</span>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="text-xs text-zinc-500 font-mono">{sandbox.socketUrl?.replace('http://', '')}</span>
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        </div>
      </div>

      {/* Terminal container */}
      <div
        ref={termRef}
        className="flex-1 overflow-hidden p-2"
        style={{ minHeight: 0 }}
      />
    </div>
  )
}
