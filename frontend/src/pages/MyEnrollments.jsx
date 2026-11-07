import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { useLiveData } from '../hooks/useLiveData'

export default function MyEnrollments() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [tab, setTab] = useState('upcoming')

  const isStudent = !!user && (user.user_type === 'calouro' || user.user_type === 'veterano')

  const { data: enrollments, loading } = useLiveData(
    () => (isStudent ? api.getMyEnrollments(user.id) : Promise.resolve([])),
    { intervalMs: 8000, deps: [user?.id, isStudent] }
  )

  if (!isStudent) {
    return (
      <div className="empty-state" style={{ marginTop: 80 }}>
        <div style={{ fontSize: 48 }}>🔒</div>
        <p>Acesso restrito</p>
        <span>Faça login como aluno para ver suas inscrições.</span>
      </div>
    )
  }

  const list_ = enrollments || []
  const upcoming = list_.filter(e => e.is_weekly || !e.is_past)
  const past = list_.filter(e => !e.is_weekly && e.is_past)
  const list = tab === 'upcoming' ? upcoming : past

  const totalAccUpcoming = upcoming.reduce((s, e) => s + (e.acc_hours || 0), 0)
  const totalAccPast = past.reduce((s, e) => s + (e.acc_hours || 0), 0)

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 60 }}>
      <div style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)', padding: '36px 28px' }}>
        <div style={{ maxWidth: 860, margin: '0 auto' }}>
          <button onClick={() => nav('/atividades')} className="btn btn-ghost" style={{ marginBottom: 16 }}>← Voltar</button>
          <span className="badge badge-cyan" style={{ marginBottom: 12, display: 'inline-block' }}>📋 Minhas Inscrições</span>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', color: 'var(--text)', marginBottom: 8 }}>
            Atividades em que estou inscrito
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Acompanhe suas próximas atividades e o histórico do que você já participou.
          </p>
        </div>
      </div>

      <div style={{ maxWidth: 860, margin: '0 auto', padding: '32px 28px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 28 }}>
          {[
            { label: 'Próximas', value: upcoming.length, color: 'var(--cyan)' },
            { label: 'Concluídas', value: past.length, color: 'var(--green)' },
            { label: 'ACC a receber', value: `${totalAccUpcoming}h`, color: 'var(--amber)' },
            { label: 'ACC conquistadas', value: `${totalAccPast}h`, color: '#a78bfa' },
          ].map(s => (
            <div key={s.label} className="card" style={{ padding: '16px 18px' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.6rem', color: s.color }}>{s.value}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 20 }}>
          <button className={`btn ${tab === 'upcoming' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ padding: '8px 16px', fontSize: '0.82rem' }}
            onClick={() => setTab('upcoming')}>
            Próximas ({upcoming.length})
          </button>
          <button className={`btn ${tab === 'past' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ padding: '8px 16px', fontSize: '0.82rem' }}
            onClick={() => setTab('past')}>
            Concluídas ({past.length})
          </button>
        </div>

        {loading ? (
          <div className="page-loader"><div className="spinner" /></div>
        ) : list.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: 48 }}>📭</div>
            <p>{tab === 'upcoming' ? 'Você ainda não está inscrito em nenhuma atividade futura' : 'Nenhuma atividade concluída ainda'}</p>
            {tab === 'upcoming' && <span>Explore o mural de atividades e participe!</span>}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {list.map(e => (
              <div key={e.enrollment_id} className="card" style={{ padding: '18px 22px', cursor: 'pointer' }}
                onClick={() => nav(`/atividades/${e.activity_id}`)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
                      <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text)' }}>{e.title}</span>
                      {e.activity_code && (
                        <span className="badge" style={{ background: 'rgba(0,212,255,0.1)', color: 'var(--cyan)', borderColor: 'rgba(0,212,255,0.3)', fontFamily: 'monospace', fontSize: '0.72rem' }}>
                          {e.activity_code}
                        </span>
                      )}
                      {e.is_weekly ? (
                        <span className="badge" style={{ background: 'rgba(167,139,250,0.15)', color: '#a78bfa', borderColor: 'rgba(167,139,250,0.3)' }}>🔁 Semanal</span>
                      ) : e.is_past ? (
                        <span className="badge" style={{ background: 'var(--surface)', color: 'var(--text-muted)' }}>Concluída</span>
                      ) : (
                        <span className="badge badge-green">Próxima</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                      <span>{e.is_weekly ? `🔁 Toda ${e.weekday || ''}` : `📅 ${e.date}`}</span>
                      <span>🕐 {e.time_start} – {e.time_end}</span>
                      <span>📍 {e.location}</span>
                      <span>👤 {e.responsible_name}</span>
                    </div>
                    {e.topic_interest && (
                      <div style={{ marginTop: 8, fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        💬 "{e.topic_interest}"
                      </div>
                    )}
                  </div>
                  <div style={{
                    textAlign: 'center', padding: '8px 16px',
                    background: e.is_past ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)',
                    border: `1px solid ${e.is_past ? 'rgba(16,185,129,0.25)' : 'rgba(245,158,11,0.25)'}`,
                    borderRadius: 10, flexShrink: 0
                  }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.3rem', color: e.is_past ? 'var(--green)' : 'var(--amber)' }}>
                      {e.acc_hours}h
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                      {e.is_past ? 'CONQUISTADO' : 'ACC PREVISTO'}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
