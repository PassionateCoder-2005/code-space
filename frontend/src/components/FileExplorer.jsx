import { useState, useEffect, useCallback } from 'react'
import { useSandbox } from '../context/SandboxContext'
import {
  FolderOpen, Folder, File, RefreshCw, ChevronRight, ChevronDown,
  FileCode, FileText, FileCog, Image
} from 'lucide-react'

function getFileIcon(filename) {
  const ext = filename.split('.').pop()?.toLowerCase()
  if (['jsx', 'tsx', 'js', 'ts'].includes(ext)) return <FileCode size={13} className="text-yellow-400" />
  if (['css', 'scss'].includes(ext)) return <FileCode size={13} className="text-cyan-400" />
  if (['json', 'config', 'js'].includes(ext)) return <FileCog size={13} className="text-orange-400" />
  if (['png', 'svg', 'jpg', 'webp'].includes(ext)) return <Image size={13} className="text-pink-400" />
  if (['md', 'txt'].includes(ext)) return <FileText size={13} className="text-zinc-400" />
  return <File size={13} className="text-zinc-500" />
}

function buildTree(files) {
  const root = {}
  for (const file of files) {
    const parts = file.split('/')
    let node = root
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]
      if (i === parts.length - 1) {
        node[part] = { __isFile: true, path: file }
      } else {
        node[part] = node[part] || {}
        node = node[part]
      }
    }
  }
  return root
}

function TreeNode({ name, node, depth = 0, onSelect, selectedFile }) {
  const isFile = node.__isFile
  const [open, setOpen] = useState(depth < 1)

  if (isFile) {
    const isSelected = selectedFile === node.path
    return (
      <button
        onClick={() => onSelect(node.path)}
        className={`w-full flex items-center gap-1.5 py-0.5 px-2 rounded text-left text-xs transition-colors ${
          isSelected
            ? 'bg-violet-600/30 text-violet-300'
            : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5'
        }`}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        {getFileIcon(name)}
        <span className="truncate">{name}</span>
      </button>
    )
  }

  const children = Object.entries(node).sort(([aName, aNode], [bName, bNode]) => {
    if (aNode.__isFile !== bNode.__isFile) return aNode.__isFile ? 1 : -1
    return aName.localeCompare(bName)
  })

  return (
    <div>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-1.5 py-0.5 px-2 rounded text-left text-xs text-zinc-400 hover:text-zinc-200 hover:bg-white/5 transition-colors"
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        {open ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
        {open ? (
          <FolderOpen size={13} className="text-violet-400" />
        ) : (
          <Folder size={13} className="text-violet-400" />
        )}
        <span className="font-medium">{name}</span>
      </button>
      {open && (
        <div>
          {children.map(([childName, childNode]) => (
            <TreeNode
              key={childName}
              name={childName}
              node={childNode}
              depth={depth + 1}
              onSelect={onSelect}
              selectedFile={selectedFile}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default function FileExplorer({ onFileSelect, selectedFile }) {
  const { sandbox } = useSandbox()
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const fetchFiles = useCallback(async () => {
    if (!sandbox) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${sandbox.agentBaseUrl}/list-files`)
      if (!res.ok) throw new Error(`Failed to list files: ${res.statusText}`)
      const data = await res.json()
      setFiles(data.file || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [sandbox])

  useEffect(() => {
    fetchFiles()
  }, [fetchFiles])

  const tree = buildTree(files)
  const topLevel = Object.entries(tree)

  return (
    <div className="flex flex-col h-full bg-zinc-900 select-none">
      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-white/5 flex-shrink-0">
        <FolderOpen size={14} className="text-violet-400" />
        <span className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">Files</span>
        <button
          onClick={fetchFiles}
          disabled={loading}
          className="ml-auto p-1 hover:bg-white/10 rounded text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Tree */}
      <div className="flex-1 overflow-y-auto py-1" style={{ scrollbarWidth: 'thin' }}>
        {error ? (
          <p className="text-xs text-red-400 px-3 py-2">{error}</p>
        ) : loading && !files.length ? (
          <div className="flex items-center gap-2 px-3 py-2 text-xs text-zinc-500">
            <RefreshCw size={12} className="animate-spin" />
            Loading…
          </div>
        ) : (
          topLevel.map(([name, node]) => (
            <TreeNode
              key={name}
              name={name}
              node={node}
              depth={0}
              onSelect={onFileSelect}
              selectedFile={selectedFile}
            />
          ))
        )}
      </div>
    </div>
  )
}
