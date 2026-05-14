import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import ActivityCard from '../components/ActivityCard'

export default function Activities() {
  const [activities, setActivities] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()
  const nav = useNavigate()

  useEffect(() => {
    api.getActivities({ status: 'approved' }).then(setActivities).finally(() => setLoading(false))
  }, [])

  const filtered = activities.filter(a =>
    a.title.toLowerCase().includes(search.toLowerCase()) ||
    a.description.toLowerCase().includes(search.toLowerCase()) ||
    a.location.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 60 }}>
      {/* Header */}
      <div style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)', padding: '36px 28px' }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <span className="badge badge-cyan" style={{ marginBottom: 12, display: 'inline-block' }}>◉ Mural de Atividades</span>
              <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', color: 'var(--text)', marginBottom: 8 }}>
                Todas as Atividades
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Grupos de estudo, workshops e sessões de mentoria disponíveis.
              </p>
            </div>
            {(user?.user_type === 'veterano' || user?.user_type === 'admin') && (
              <button className="btn btn-primary" onClick={() => nav('/atividades/nova')}>
                + Propor Atividade
              </button>
            )}
          </div>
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
            <div style={{ fontSize: 48 }}>📭</div>
            <p>Nenhuma atividade encontrada</p>
            <span>Tente outros termos de busca</span>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 20 }}>
            {filtered.map((a, i) => (
              <ActivityCard key={a.id} activity={a} style={{ animationDelay: `${i * 0.06}s` }} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
