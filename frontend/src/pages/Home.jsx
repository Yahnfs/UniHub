import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import ActivityCard from '../components/ActivityCard'

export default function Home() {
  const [activities, setActivities] = useState([])
  const [stats, setStats] = useState(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()
  const nav = useNavigate()

  useEffect(() => {
    Promise.all([
      api.getActivities({ status: 'approved' }),
      api.getStats()
    ]).then(([acts, s]) => {
      setActivities(acts)
      setStats(s)
    }).finally(() => setLoading(false))
  }, [])

  const filtered = activities.filter(a =>
    a.title.toLowerCase().includes(search.toLowerCase()) ||
    a.description.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* Hero */}
      <div style={{
        position: 'relative', overflow: 'hidden',
        background: 'linear-gradient(160deg, #0a0f1e 0%, #0d1830 50%, #091525 100%)',
        padding: '64px 28px 48px',
        borderBottom: '1px solid var(--border)'
      }}>
        {/* Mesh bg */}
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'radial-gradient(ellipse 60% 50% at 70% 50%, rgba(0,212,255,0.06) 0%, transparent 70%)',
        }} />
        <div style={{
          position: 'absolute', top: -60, right: '15%',
          width: 300, height: 300, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0,85,255,0.08) 0%, transparent 70%)',
          pointerEvents: 'none'
        }} />

        <div style={{ maxWidth: 900, margin: '0 auto', position: 'relative' }}>
          <div style={{ marginBottom: 8 }}>
            <span className="badge badge-cyan">Projeto Integrador de Extensão · UniSales</span>
          </div>
          <h1 style={{
            fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 5vw, 3rem)',
            fontWeight: 800, lineHeight: 1.15, marginBottom: 16, marginTop: 12,
            color: 'var(--text)'
          }}>
            Atividades Curriculares<br />
            <span style={{ color: 'var(--cyan)' }}>Complementares</span>{' '}
            <span style={{ color: 'var(--text-muted)', fontWeight: 300 }}>para o seu curso</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', maxWidth: 560, lineHeight: 1.6, marginBottom: 32 }}>
            Encontre grupos de estudo, mentorias e atividades que geram horas complementares.
            Conecte-se com veteranos que já trilharam esse caminho.
          </p>

          {/* Search */}
          <div style={{ position: 'relative', maxWidth: 560 }}>
            <span style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', fontSize: 18, opacity: 0.4 }}>⌕</span>
            <input
              className="input"
              style={{ paddingLeft: 44, height: 50, fontSize: '0.95rem', borderRadius: 12 }}
              placeholder="Buscar atividades, temas, assuntos..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Stats bar */}
      {stats && (
        <div style={{
          background: 'var(--bg2)', borderBottom: '1px solid var(--border)',
          padding: '14px 28px'
        }}>
          <div style={{
            maxWidth: 900, margin: '0 auto',
            display: 'flex', gap: 32, flexWrap: 'wrap'
          }}>
            {[
              { label: 'Atividades Ativas', value: stats.total_activities, color: 'var(--cyan)' },
              { label: 'Mentores', value: stats.total_veterans, color: '#3b82f6' },
              { label: 'Horas Disponíveis', value: `${stats.total_acc_hours}h ACC`, color: '#10b981' },
              { label: 'Inscrições', value: stats.total_enrollments, color: '#f59e0b' },
            ].map(s => (
              <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.3rem', color: s.color }}>
                  {s.value}
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-dim)', fontWeight: 500 }}>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Activities grid */}
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '40px 28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <div className="section-title">Atividades Disponíveis</div>
            <div className="section-sub">{filtered.length} atividade{filtered.length !== 1 ? 's' : ''} encontrada{filtered.length !== 1 ? 's' : ''}</div>
          </div>
          {(user?.user_type === "veterano" || user?.user_type === 'admin') && (
            <button className="btn btn-primary" onClick={() => nav('/atividades/nova')}>
              + Nova Atividade
            </button>
          )}
        </div>

        {loading ? (
          <div className="page-loader"><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: 48 }}>📭</div>
            <p>Nenhuma atividade encontrada</p>
            <span>Tente outros termos de busca</span>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: 20
          }}>
            {filtered.map((a, i) => (
              <ActivityCard key={a.id} activity={a} style={{ animationDelay: `${i * 0.06}s` }} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
