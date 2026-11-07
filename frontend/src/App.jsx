import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Veterans from './pages/Veterans'
import Activities from './pages/Activities'
import ActivityDetail from './pages/ActivityDetail'
import NewActivity from './pages/NewActivity'
import Admin from './pages/Admin'
import Profile from './pages/Profile'
import Doubts from './pages/Doubts'
import ProfessorPanel from './pages/ProfessorPanel'
import MyEnrollments from './pages/MyEnrollments'
import History from './pages/History'
import WeeklyEvents from './pages/WeeklyEvents'
import { useAuth } from './contexts/AuthContext'

export default function App() {
  const { loading } = useAuth()
  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
      <div className="spinner" />
    </div>
  )
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/veteranos" element={<Veterans />} />
        <Route path="/atividades" element={<Activities />} />
        <Route path="/atividades/nova" element={<NewActivity />} />
        <Route path="/atividades/:id" element={<ActivityDetail />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/perfil" element={<Profile />} />
        <Route path="/duvidas" element={<Doubts />} />
        <Route path="/professor" element={<ProfessorPanel />} />
        <Route path="/minhas-inscricoes" element={<MyEnrollments />} />
        <Route path="/historico" element={<History />} />
        <Route path="/eventos-semanais" element={<WeeklyEvents />} />
      </Routes>
    </>
  )
}
