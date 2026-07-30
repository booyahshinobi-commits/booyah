import { Routes, Route } from 'react-router-dom'
import WorkspaceLayout from './layouts/WorkspaceLayout'
import WorkspacePage from './pages/WorkspacePage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<WorkspaceLayout />}>
        <Route index element={<WorkspacePage />} />
      </Route>
    </Routes>
  )
}

export default App
