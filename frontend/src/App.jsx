import { SandboxProvider, useSandbox } from './context/SandboxContext'
import LandingScreen from './components/LandingScreen'
import WorkspaceLayout from './components/WorkspaceLayout'

function AppContent() {
  const { sandbox } = useSandbox()
  return sandbox ? <WorkspaceLayout /> : <LandingScreen />
}

export default function App() {
  return (
    <SandboxProvider>
      <AppContent />
    </SandboxProvider>
  )
}
