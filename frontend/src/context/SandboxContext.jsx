import { createContext, useContext, useState, useCallback } from 'react'

const SandboxContext = createContext(null)

async function parseErrorMessage(res, fallback) {
  try {
    const data = await res.json()
    return data.message || data.error || fallback
  } catch {
    return fallback
  }
}

export function SandboxProvider({ children }) {
  const [projects, setProjects] = useState([])
  const [isLoadingProjects, setIsLoadingProjects] = useState(false)
  const [projectsError, setProjectsError] = useState(null)

  const [sandbox, setSandbox] = useState(null)
  const [isCreatingProject, setIsCreatingProject] = useState(false)
  const [creatingSandboxForId, setCreatingSandboxForId] = useState(null)
  const [error, setError] = useState(null)

  const isCreating = isCreatingProject || creatingSandboxForId !== null

  const fetchProjects = useCallback(async () => {
    setIsLoadingProjects(true)
    setProjectsError(null)
    try {
      const res = await fetch('/api/sandbox/projects', {
        method: 'GET',
        credentials: 'include',
      })
      if (!res.ok) {
        const msg = await parseErrorMessage(
          res,
          res.status === 401
            ? 'Unauthorized (401) — please sign in to view your projects.'
            : `Failed to fetch projects: ${res.statusText}`
        )
        throw new Error(msg)
      }
      const data = await res.json()
      setProjects(Array.isArray(data.projects) ? data.projects : [])
    } catch (err) {
      setProjectsError(err.message)
    } finally {
      setIsLoadingProjects(false)
    }
  }, [])

  const createProject = useCallback(async (projectName) => {
    const trimmedName = projectName?.trim()
    if (!trimmedName) {
      throw new Error('Project name is required')
    }

    setIsCreatingProject(true)
    setError(null)
    try {
      const res = await fetch('/api/sandbox/project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ projectName: trimmedName }),
      })
      if (!res.ok) {
        const msg = await parseErrorMessage(
          res,
          res.status === 401
            ? 'Unauthorized (401) — please sign in to create a project.'
            : `Failed to create project: ${res.statusText}`
        )
        throw new Error(msg)
      }
      const data = await res.json()
      const idMatch = data.message?.match(/ID:\s*([a-zA-Z0-9_-]+)/i)
      const projectId =
        data.projectId || data.id || data.project?.id || data.project?._id || idMatch?.[1]

      if (!projectId) {
        throw new Error('Could not parse project ID from response')
      }

      const newProject = { id: projectId, projectName: trimmedName }
      setProjects((prev) => {
        if (prev.some((p) => p.id === projectId)) return prev
        return [newProject, ...prev]
      })
      return newProject
    } catch (err) {
      setError(err.message)
      throw err
    } finally {
      setIsCreatingProject(false)
    }
  }, [])

  const createSandbox = useCallback(async (projectOrId) => {
    const projectId = typeof projectOrId === 'string' ? projectOrId : projectOrId?.id
    const projectName = typeof projectOrId === 'string' ? null : projectOrId?.projectName

    if (!projectId) {
      setError('A projectId is required to start a sandbox')
      return null
    }

    setCreatingSandboxForId(projectId)
    setError(null)
    try {
      const res = await fetch('/api/sandbox/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ projectId }),
      })
      if (!res.ok) {
        const msg = await parseErrorMessage(
          res,
          res.status === 401
            ? 'Unauthorized (401) — please sign in to start a sandbox.'
            : `Failed to create sandbox: ${res.statusText}`
        )
        throw new Error(msg)
      }
      const data = await res.json()
      const urlMatch = data.previewUrl?.match(/https?:\/\/([^.]+)\.preview\.localhost/i)
      const msgMatch = data.message?.match(/ID:\s*([a-zA-Z0-9_-]+)/i)
      const sandboxId = urlMatch?.[1] || msgMatch?.[1] || data.sandboxId

      if (!sandboxId) {
        throw new Error('Could not parse sandbox ID from response')
      }

      const createdSandbox = {
        sandboxId,
        projectId,
        projectName: projectName || projects.find((p) => p.id === projectId)?.projectName || null,
        previewUrl: data.previewUrl,
        agentBaseUrl: `http://${sandboxId}.agent.localhost`,
        socketUrl: `http://${sandboxId}.agent.localhost`,
        status: data.status,
      }
      setSandbox(createdSandbox)
      return createdSandbox
    } catch (err) {
      setError(err.message)
      return null
    } finally {
      setCreatingSandboxForId(null)
    }
  }, [projects])

  const createProjectAndStartSandbox = useCallback(
    async (projectName) => {
      try {
        const project = await createProject(projectName)
        if (project?.id) {
          await createSandbox(project)
        }
      } catch {
        // Error state already captured in context
      }
    },
    [createProject, createSandbox]
  )

  const exitSandbox = useCallback(() => {
    setSandbox(null)
    setError(null)
  }, [])

  return (
    <SandboxContext.Provider
      value={{
        projects,
        isLoadingProjects,
        projectsError,
        fetchProjects,
        sandbox,
        isCreating,
        isCreatingProject,
        creatingSandboxForId,
        error,
        createProject,
        createSandbox,
        createProjectAndStartSandbox,
        exitSandbox,
      }}
    >
      {children}
    </SandboxContext.Provider>
  )
}

export function useSandbox() {
  const ctx = useContext(SandboxContext)
  if (!ctx) throw new Error('useSandbox must be used within SandboxProvider')
  return ctx
}
