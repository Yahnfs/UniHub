import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { useLiveData } from '../hooks/useLiveData'
import ActivityCard from '../components/ActivityCard'

const WEEKDAY_ORDER = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo']

export default function WeeklyEvents() {
  const { user } = useAuth()
  const nav = useNavigate()

  const { data: activities, loading } = useLiveData(
    () => api.getActivities({ is_weekly: 1 }),
    { intervalMs: 15000 }
  )

  const sorted = [...(activities || [])].sort((a, b) =>
    WEEKDAY_ORDER.indexOf(a.weekday) - WEEKDAY_ORDER.indexOf(b.weekday)
  )

  const grouped = WEEKDAY_ORDER.map(day => ({
    day,
    items: sorted.filter(a => a.weekday === day)
  })).filter(g => g.items.length > 0)

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 60 }}>
      <div style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)', padding: '36px 28px' }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <button onClick={() => nav('/atividades')} className="btn btn-ghost" style={{ marginBottom: 16 }}>← Voltar</button>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <span className="badge" style={{ background: 'rgba(167,139,250,0.15)', color: '#a78bfa', borderColor: 'rgba(167,139,250,0.3)', marginBottom: 12, display: 'inline-block' }}>
                🔁 Eventos Semanais
              </span>
              <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', color: 'var(--text)', marginBottom: 8 }}>
                Eventos Fixos da Semana
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Atividades recorrentes que ocorrem toda semana, durante todo o período letivo.
              </p>
            </div>
            {user?.user_type === 'admin' && (
              <button className="btn btn-primary" onClick={() => nav('/admin')}>
                ⚙ Gerenciar no Painel Admin
              </button>
            )}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 960, margin: '0 auto', padding: '36px 28px' }}>
        {loading ? (
          <div className="page-loader"><div className="spinner" /></div>
        ) : grouped.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: 48 }}>🗓️</div>
            <p>Nenhum evento semanal cadastrado ainda</p>
            <span>Apenas a coordenação (Admin) pode cadastrar eventos semanais.</span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            {grouped.map(g => (
              <div key={g.day}>
                <div style={{
                  fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem',
                  color: 'var(--cyan)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 10
                }}>
                  <span style={{
                    display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
                    background: 'var(--cyan)', boxShadow: '0 0 8px rgba(0,212,255,0.6)'
                  }} />
                  {g.day}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 20 }}>
                  {g.items.map((a, i) => (
                    <ActivityCard key={a.id} activity={a} style={{ animationDelay: `${i * 0.06}s` }} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
