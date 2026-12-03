import { useState, useEffect } from 'react'
import { useSandbox } from '../context/SandboxContext'
import {
  Boxes,
  Zap,
  Terminal,
  Eye,
  MessageSquare,
  Loader2,
  FolderPlus,
  FolderKanban,
  Play,
  RefreshCw,
  AlertCircle,
} from 'lucide-react'

export default function LandingScreen() {
  const {
    projects,
    isLoadingProjects,
    projectsError,
    fetchProjects,
    createProject,
    createSandbox,
    createProjectAndStartSandbox,
    isCreating,
    isCreatingProject,
    creatingSandboxForId,
    error,
  } = useSandbox()

  const [projectName, setProjectName] = useState('')

  useEffect(() => {
    fetchProjects()
  }, [fetchProjects])

  const handleCreateAndStart = async (e) => {
    e.preventDefault()
    if (!projectName.trim() || isCreating) return
    await createProjectAndStartSandbox(projectName)
  }

  const handleCreateOnly = async () => {
    if (!projectName.trim() || isCreating) return
    try {
      await createProject(projectName)
      setProjectName('')
    } catch {
      // Error is displayed from context
    }
  }

  return (
    <div className="min-h-screen bg-[#0d0d0d] flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden">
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

      <div className="relative z-10 w-full max-w-2xl flex flex-col items-center gap-6 text-center">
        {/* Badge */}
        <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5 text-xs text-zinc-400 tracking-widest uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
          AI Sandbox
        </div>

        <h1 className="text-4xl sm:text-6xl font-bold text-white leading-tight">
          Build with{' '}
          <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent">
            AI
          </span>
          <br />
          in seconds
        </h1>

        <p className="max-w-md text-zinc-400 text-base sm:text-lg">
          Create or select a project, spin up an isolated sandbox, and watch the AI write, preview,
          and deploy it — live.
        </p>

        {/* Features */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-lg">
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

        {/* Create Project & Start Sandbox card */}
        <form
          onSubmit={handleCreateAndStart}
          className="w-full bg-zinc-900/80 border border-white/10 rounded-2xl p-5 backdrop-blur-md text-left space-y-3 shadow-xl shadow-black/40"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
            <FolderPlus size={16} className="text-violet-400" />
            <span>New Project</span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Enter project name (e.g. snake-game)"
              disabled={isCreating}
              className="flex-1 bg-zinc-800/90 border border-white/10 focus:border-violet-500/60 rounded-xl px-4 py-3 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!projectName.trim() || isCreating}
              className="group flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm px-6 py-3 rounded-xl shadow-lg shadow-violet-900/40 transition-all duration-200 active:scale-95 whitespace-nowrap"
            >
              {isCreatingProject || (creatingSandboxForId && !projects.some((p) => p.id === creatingSandboxForId)) ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>{isCreatingProject ? 'Creating Project…' : 'Starting Sandbox…'}</span>
                </>
              ) : (
                <>
                  <Zap size={16} />
                  <span>Start Sandbox</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Creates a project and boots a fresh sandbox immediately.</span>
            <button
              type="button"
              onClick={handleCreateOnly}
              disabled={!projectName.trim() || isCreating}
              className="text-violet-400 hover:text-violet-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              + Create project only
            </button>
          </div>
        </form>

        {error && (
          <div className="w-full flex items-center gap-2 text-left text-red-400 text-sm bg-red-900/20 border border-red-700/30 rounded-xl px-4 py-3">
            <AlertCircle size={16} className="flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Existing Projects List */}
        <div className="w-full bg-zinc-900/60 border border-white/10 rounded-2xl p-5 backdrop-blur-md text-left space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-200">
              <FolderKanban size={16} className="text-cyan-400" />
              <span>Your Projects</span>
              {projects.length > 0 && (
                <span className="text-xs font-normal text-zinc-500 bg-zinc-800 px-2 py-0.5 rounded-full">
                  {projects.length}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={fetchProjects}
              disabled={isLoadingProjects}
              className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-200 px-2.5 py-1 rounded-lg hover:bg-white/5 transition-colors disabled:opacity-50"
            >
              <RefreshCw size={12} className={isLoadingProjects ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {projectsError ? (
            <div className="flex items-center justify-between gap-3 text-xs text-red-400 bg-red-900/20 border border-red-700/30 rounded-xl px-3.5 py-2.5">
              <span>{projectsError}</span>
              <button
                type="button"
                onClick={fetchProjects}
                className="text-red-300 hover:text-white underline flex-shrink-0"
              >
                Retry
              </button>
            </div>
          ) : isLoadingProjects && projects.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-zinc-500">
              <Loader2 size={16} className="animate-spin" />
              <span>Loading your projects…</span>
            </div>
          ) : projects.length === 0 ? (
            <p className="text-xs text-zinc-500 text-center py-5">
              No projects yet. Create one above to get started.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
              {projects.map((project) => {
                const isStartingThis = creatingSandboxForId === project.id
                return (
                  <div
                    key={project.id}
                    className="flex items-center justify-between gap-3 bg-zinc-800/70 hover:bg-zinc-800 border border-white/5 hover:border-violet-500/30 rounded-xl px-3.5 py-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-200 truncate">
                        {project.projectName}
                      </p>
                      <p className="text-[11px] text-zinc-500 font-mono truncate">{project.id}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => createSandbox(project)}
                      disabled={isCreating}
                      className="flex items-center gap-1.5 bg-violet-600/90 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-medium px-3 py-1.5 rounded-lg transition-colors flex-shrink-0"
                    >
                      {isStartingThis ? (
                        <>
                          <Loader2 size={12} className="animate-spin" />
                          <span>Starting…</span>
                        </>
                      ) : (
                        <>
                          <Play size={12} />
                          <span>Start</span>
                        </>
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
