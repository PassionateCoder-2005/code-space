import { useState } from 'react'
import { useSandbox } from '../context/SandboxContext'
import ChatPanel from './ChatPanel'
import TerminalPanel from './TerminalPanel'
import PreviewPanel from './PreviewPanel'
import FileExplorer from './FileExplorer'
import FileViewer from './FileViewer'
import {
  MessageSquare, Terminal, Eye,
  PanelLeftClose, PanelLeftOpen, Boxes, ExternalLink, ArrowLeft,
} from 'lucide-react'

const TABS = [
  { id: 'chat', label: 'Chat', Icon: MessageSquare },
  { id: 'terminal', label: 'Terminal', Icon: Terminal },
  { id: 'preview', label: 'Preview', Icon: Eye },
]

export default function WorkspaceLayout() {
  const { sandbox, exitSandbox } = useSandbox()
  const [activeTab, setActiveTab] = useState('chat')
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [selectedFile, setSelectedFile] = useState(null)

  // When a file is selected open the file viewer panel
  const handleFileSelect = (path) => {
    setSelectedFile(path)
  }

  const closeFileViewer = () => setSelectedFile(null)

  return (
    <div className="h-screen bg-[#0d0d0d] flex flex-col overflow-hidden">
      {/* Top bar */}
      <header className="flex items-center gap-3 px-4 py-2.5 border-b border-white/5 bg-zinc-900/90 backdrop-blur-sm flex-shrink-0 z-10">
        {/* Back to projects */}
        <button
          onClick={exitSandbox}
          className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-zinc-200 transition-colors"
          title="Back to projects"
        >
          <ArrowLeft size={16} />
        </button>

        {/* Logo */}
        <div className="flex items-center gap-2 mr-1">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center">
            <Boxes size={13} className="text-white" />
          </div>
          <span className="text-sm font-bold bg-gradient-to-r from-violet-400 to-fuchsia-400 bg-clip-text text-transparent hidden sm:block">
            {sandbox?.projectName || 'AI Sandbox'}
          </span>
        </div>

        {/* Sandbox info pill */}
        <div className="flex items-center gap-2 bg-zinc-800 border border-white/10 rounded-full px-3 py-1 max-w-[200px] sm:max-w-xs">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse flex-shrink-0" />
          <span className="text-xs text-zinc-400 font-mono truncate">{sandbox?.sandboxId}</span>
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Tabs */}
        <nav className="flex items-center gap-1 bg-zinc-800/60 border border-white/5 rounded-xl p-1">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 ${
                activeTab === id
                  ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/30'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
              }`}
            >
              <Icon size={13} />
              <span className="hidden sm:block">{label}</span>
            </button>
          ))}
        </nav>

        {/* Sidebar toggle */}
        <button
          onClick={() => setSidebarOpen(o => !o)}
          className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-zinc-200 transition-colors"
          title={sidebarOpen ? 'Hide files' : 'Show files'}
        >
          {sidebarOpen ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
        </button>

        {/* Open preview */}
        <a
          href={sandbox?.previewUrl}
          target="_blank"
          rel="noreferrer"
          className="p-1.5 hover:bg-white/10 rounded-lg text-zinc-400 hover:text-zinc-200 transition-colors hidden sm:flex items-center"
          title="Open preview in new tab"
        >
          <ExternalLink size={16} />
        </a>
      </header>

      {/* Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* File sidebar */}
        <aside
          className={`border-r border-white/5 overflow-hidden transition-all duration-200 flex-shrink-0 ${
            sidebarOpen ? 'w-56' : 'w-0'
          }`}
        >
          <div className="w-56 h-full">
            <FileExplorer onFileSelect={handleFileSelect} selectedFile={selectedFile} />
          </div>
        </aside>

        {/* Main content area — split vertically when a file is open */}
        <div className="flex-1 overflow-hidden flex flex-col">

          {/* File viewer — slides in from top when a file is selected */}
          {selectedFile && (
            <div className="border-b border-white/5 overflow-hidden flex-shrink-0" style={{ height: '45%' }}>
              <FileViewer filePath={selectedFile} onClose={closeFileViewer} />
            </div>
          )}

          {/* Main panels */}
          <main className="flex-1 overflow-hidden">
            <div className={activeTab === 'chat' ? 'h-full' : 'hidden'}>
              <ChatPanel />
            </div>
            <div className={activeTab === 'terminal' ? 'h-full' : 'hidden'}>
              <TerminalPanel />
            </div>
            <div className={activeTab === 'preview' ? 'h-full' : 'hidden'}>
              <PreviewPanel />
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
