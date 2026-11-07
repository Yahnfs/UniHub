import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useLiveData } from '../hooks/useLiveData'
import ActivityCard from '../components/ActivityCard'

export default function History() {
  const [search, setSearch] = useState('')
  const nav = useNavigate()

  const { data: activities, loading } = useLiveData(
    () => api.getActivities({ status: 'approved', history: true }),
    { intervalMs: 15000 }
  )

  const filtered = (activities || []).filter(a =>
    a.title.toLowerCase().includes(search.toLowerCase()) ||
    a.description.toLowerCase().includes(search.toLowerCase()) ||
    a.location.toLowerCase().includes(search.toLowerCase())
  ).sort((a, b) => b.date.localeCompare(a.date))

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 60 }}>
      <div style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)', padding: '36px 28px' }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <button onClick={() => nav('/atividades')} className="btn btn-ghost" style={{ marginBottom: 16 }}>← Voltar</button>
          <span className="badge" style={{ background: 'rgba(148,163,184,0.15)', color: '#94a3b8', borderColor: 'rgba(148,163,184,0.3)', marginBottom: 12, display: 'inline-block' }}>
            🕓 Histórico
          </span>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', color: 'var(--text)', marginBottom: 8 }}>
            Atividades Já Realizadas
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Eventos e atividades que já aconteceram.
          </p>
          <div style={{ position: 'relative', maxWidth: 520, marginTop: 20 }}>
            <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', opacity: 0.4 }}>⌕</span>
            <input className="input" style={{ paddingLeft: 40 }}
              placeholder="Buscar por título, descrição, local..."
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 960, margin: '0 auto', padding: '36px 28px' }}>
        {loading ? (
          <div className="page-loader"><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: 48 }}>🕓</div>
            <p>Nenhuma atividade no histórico ainda</p>
            <span>Atividades aprovadas com data já passada aparecerão aqui.</span>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 20, opacity: 0.85 }}>
            {filtered.map((a, i) => (
              <ActivityCard key={a.id} activity={a} style={{ animationDelay: `${i * 0.06}s` }} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
