import { createContext, useContext, useState, useCallback } from 'react'

const SandboxContext = createContext(null)

export function SandboxProvider({ children }) {
  const [sandbox, setSandbox] = useState(null) // { sandboxId, previewUrl, agentBaseUrl }
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState(null)

  const createSandbox = useCallback(async () => {
    setIsCreating(true)
    setError(null)
    try {
      const res = await fetch('/api/sandbox/create', { method: 'POST' })
      if (!res.ok) throw new Error(`Failed to create sandbox: ${res.statusText}`)
      const data = await res.json()
      // Extract sandbox ID from message or previewUrl
      const urlMatch = data.previewUrl?.match(/http:\/\/([^.]+)\.preview\.localhost/)
      const sandboxId = urlMatch ? urlMatch[1] : null
      if (!sandboxId) throw new Error('Could not parse sandbox ID from response')
      setSandbox({
        sandboxId,
        previewUrl: data.previewUrl,
        agentBaseUrl: `http://${sandboxId}.agent.localhost`,
        socketUrl: `http://${sandboxId}.agent.localhost`,
        status: data.status,
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setIsCreating(false)
    }
  }, [])

  return (
    <SandboxContext.Provider value={{ sandbox, isCreating, error, createSandbox }}>
      {children}
    </SandboxContext.Provider>
  )
}

export function useSandbox() {
  const ctx = useContext(SandboxContext)
  if (!ctx) throw new Error('useSandbox must be used within SandboxProvider')
  return ctx
}
