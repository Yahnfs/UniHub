import { useState, useEffect, useRef } from 'react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { useLiveData } from '../hooks/useLiveData'

function StatusBadge({ status }) {
  const map = {
    pending_professor: ['badge-amber', 'Aguardando você'],
    pending_admin: ['badge-blue', 'Com a Coordenação'],
    approved: ['badge-green', 'Aprovada'],
    rejected: ['badge-red', 'Recusada'],
  }
  const [cls, label] = map[status] || ['badge-blue', status]
  return <span className={`badge ${cls}`}>{label}</span>
}

function ReviewModal({ activity, onClose, onDone }) {
  const [accHours, setAccHours] = useState(activity.original_acc_hours ?? activity.acc_hours)
  const [submitting, setSubmitting] = useState(null)
  const [err, setErr] = useState('')

  const handleDecision = async (decision) => {
    if (decision === 'approve' && (accHours === '' || isNaN(accHours) || parseInt(accHours) < 0)) {
      setErr('Informe um valor de horas ACC válido')
      return
    }
    setErr(''); setSubmitting(decision)
    try {
      await api.professorReview(activity.id, parseInt(accHours) || 0, decision)
      onDone()
    } catch (e) {
      setErr(e.message)
    } finally {
      setSubmitting(null)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
        <div className="modal-title">Avaliar Proposta</div>
        <div style={{ padding: '14px 16px', background: 'var(--surface)', borderRadius: 10, marginBottom: 16, fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          <strong style={{ color: 'var(--text)' }}>{activity.title}</strong>
          <br />Proposto por: {activity.responsible_name}
          <br />📅 {activity.date} · {activity.time_start} – {activity.time_end}
          <br />📍 {activity.location}
        </div>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: 1.6, marginBottom: 16 }}>
          {activity.description}
        </p>

        {err && <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: 'var(--red)', fontSize: '0.85rem' }}>{err}</div>}

        <div className="form-group" style={{ margin: '0 0 18px' }}>
          <label className="label">Horas ACC sugeridas pelo veterano: <strong style={{ color: 'var(--cyan)' }}>{activity.original_acc_hours ?? activity.acc_hours}h</strong></label>
          <label className="label" style={{ marginTop: 8 }}>Defina o valor de horas ACC para esta atividade *</label>
          <input className="input" type="number" min="0" max="100" value={accHours}
            onChange={e => setAccHours(e.target.value)} style={{ maxWidth: 140 }} />
          <span style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: 4 }}>
            Avalie o escopo da proposta e ajuste o valor se necessário. Esta sugestão seguirá para aprovação final da coordenação.
          </span>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>Cancelar</button>
          <button className="btn btn-danger" style={{ flex: 1, justifyContent: 'center' }}
            disabled={submitting !== null} onClick={() => handleDecision('reject')}>
            {submitting === 'reject' ? '...' : '✗ Recusar'}
          </button>
          <button className="btn btn-success" style={{ flex: 1.4, justifyContent: 'center' }}
            disabled={submitting !== null} onClick={() => handleDecision('approve')}>
            {submitting === 'approve' ? '...' : '✓ Enviar à Coordenação'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function ProfessorPanel() {
  const { user } = useAuth()
  const [tab, setTab] = useState('token')
  const [tokenData, setTokenData] = useState(null)
  const [countdown, setCountdown] = useState(0)
  const [reviewing, setReviewing] = useState(null)
  const timerRef = useRef(null)

  if (!user || user.user_type !== 'professor') {
    return (
      <div className="empty-state" style={{ marginTop: 80 }}>
        <div style={{ fontSize: 48 }}>🔒</div>
        <p>Acesso restrito</p>
        <span>Apenas professores têm acesso a este painel.</span>
      </div>
    )
  }

  // Atividades + estatísticas, com revalidação automática (corrige a
  // lentidão de propagação entre o veterano, o professor e o admin).
  const { data, loading, refresh: refreshActivities } = useLiveData(
    () => Promise.all([api.getActivities({ is_weekly: 0 }), api.getStats()])
      .then(([acts, s]) => ({ activities: acts, stats: s })),
    { intervalMs: 5000 }
  )
  const activities = data?.activities || []
  const stats = data?.stats || null

  const loadToken = () => {
    api.getProfessorToken().then(d => {
      setTokenData(d)
      setCountdown(d.expires_in_seconds)
    }).catch(() => {})
  }

  useEffect(() => {
    loadToken()
  }, [])

  // Countdown timer
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCountdown(c => {
        if (c <= 1) { loadToken(); return 0 }
        return c - 1
      })
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [])

  const handleRefreshToken = async () => {
    const d = await api.refreshProfessorToken()
    setTokenData(d)
    setCountdown(d.expires_in_seconds)
  }

  const pendingProfessor = activities.filter(a => a.status === 'pending_professor')
  const pendingAdmin = activities.filter(a => a.status === 'pending_admin')
  const approved = activities.filter(a => a.status === 'approved')
  const rejected = activities.filter(a => a.status === 'rejected')

  const fmtTime = (secs) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0')
    const s = (secs % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  const pct = tokenData ? (countdown / 1800) * 100 : 100

  const lists = {
    pending: pendingProfessor,
    pending_admin: pendingAdmin,
    approved,
    rejected,
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 60 }}>
      <div style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)', padding: '36px 28px' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <span className="badge" style={{ background: 'rgba(167,139,250,0.2)', color: '#a78bfa', borderColor: 'rgba(167,139,250,0.3)', marginBottom: 12, display: 'inline-block' }}>🎓 Painel do Professor</span>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.9rem', color: 'var(--text)' }}>
            Olá, {user.name?.split(' ')[0]}
          </h1>
          {user.areas && <p style={{ color: 'var(--text-muted)', marginTop: 6, fontSize: '0.9rem' }}>Áreas: {user.areas}</p>}
        </div>
      </div>

      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 28px' }}>
        {/* Stats */}
        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14, marginBottom: 28 }}>
            {[
              { label: 'Aguardando você', value: pendingProfessor.length, color: 'var(--amber)' },
              { label: 'Com Coordenação', value: pendingAdmin.length, color: '#3b82f6' },
              { label: 'Aprovadas', value: approved.length, color: 'var(--green)' },
              { label: 'Recusadas', value: rejected.length, color: 'var(--red)' },
              { label: 'Total Alunos', value: stats.total_users, color: '#3b82f6' },
            ].map(s => (
              <div key={s.label} className="card" style={{ padding: '18px 20px' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.8rem', color: s.color }}>{s.value}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 24, flexWrap: 'wrap' }}>
          {[
            { key: 'token', label: '🔑 Token de Verificação' },
            { key: 'pending', label: `Aguardando você (${pendingProfessor.length})` },
            { key: 'pending_admin', label: `Com Coordenação (${pendingAdmin.length})` },
            { key: 'approved', label: `Aprovadas (${approved.length})` },
            { key: 'rejected', label: `Recusadas (${rejected.length})` },
          ].map(t => (
            <button key={t.key}
              className={`btn ${tab === t.key ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '8px 16px', fontSize: '0.82rem' }}
              onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'token' && tokenData && (
          <div style={{ maxWidth: 500 }}>
            <div className="card" style={{ padding: 32, textAlign: 'center' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
                Token para Veteranos
              </div>
              <div style={{
                fontFamily: 'var(--font-display)', fontWeight: 800,
                fontSize: '3rem', letterSpacing: '0.25em', color: 'var(--cyan)',
                padding: '16px 24px', background: 'var(--surface)', borderRadius: 12,
                border: '2px solid rgba(0,212,255,0.3)', marginBottom: 20,
                textShadow: '0 0 20px rgba(0,212,255,0.4)'
              }}>
                {tokenData.token}
              </div>

              {/* Progress bar */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  <span>Expira em</span>
                  <span style={{ color: countdown < 120 ? 'var(--red)' : 'var(--green)', fontWeight: 700 }}>{fmtTime(countdown)}</span>
                </div>
                <div style={{ height: 6, background: 'var(--surface)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', borderRadius: 3,
                    width: `${pct}%`,
                    background: pct > 30 ? 'var(--green)' : 'var(--red)',
                    transition: 'width 1s linear, background 0.3s'
                  }} />
                </div>
              </div>

              <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: 20, lineHeight: 1.6 }}>
                Compartilhe este código com alunos veteranos para que possam criar suas contas. O token é renovado automaticamente a cada 30 minutos.
              </p>

              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleRefreshToken}>
                🔄 Atualizar Token Agora
              </button>
            </div>
          </div>
        )}

        {tab !== 'token' && (
          loading ? (
            <div className="page-loader"><div className="spinner" /></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {tab === 'pending_admin' && (
                <div style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 10, padding: '12px 16px', marginBottom: 4, fontSize: '0.82rem', color: '#3b82f6' }}>
                  ℹ️ Estas propostas já foram avaliadas por você e aguardam aprovação final da coordenação (Admin).
                </div>
              )}
              {lists[tab].length === 0 ? (
                <div className="empty-state"><p>Nenhuma atividade neste status</p></div>
              ) : lists[tab].map(a => (
                <div key={a.id} className="card" style={{ padding: '20px 24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text)' }}>{a.title}</span>
                        <StatusBadge status={a.status} />
                        {a.activity_code && (
                          <span className="badge" style={{ background: 'rgba(0,212,255,0.1)', color: 'var(--cyan)', borderColor: 'rgba(0,212,255,0.3)', fontFamily: 'monospace', fontSize: '0.78rem' }}>
                            {a.activity_code}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 8, lineHeight: 1.5 }}>
                        {a.description.slice(0, 160)}{a.description.length > 160 ? '...' : ''}
                      </div>
                      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                        <span>📅 {a.date}</span>
                        <span>📍 {a.location}</span>
                        <span>👤 {a.responsible_name}</span>
                        {tab === 'pending' ? (
                          <span>⏱ Sugestão: {a.original_acc_hours}h ACC</span>
                        ) : (
                          <span>⏱ {a.acc_hours}h ACC</span>
                        )}
                        <span>👥 {a.enrolled_count || 0}/{a.max_slots}</span>
                      </div>
                      {a.linked_doubt_ids && (
                        <div style={{ marginTop: 8, fontSize: '0.78rem', color: '#f472b6' }}>
                          🔗 Dúvidas vinculadas: {a.linked_doubt_ids}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
                      {a.status === 'pending_professor' && (
                        <button className="btn btn-primary"
                          style={{ padding: '8px 16px', fontSize: '0.82rem' }}
                          onClick={() => setReviewing(a)}>
                          🔍 Avaliar Proposta
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {reviewing && (
        <ReviewModal
          activity={reviewing}
          onClose={() => setReviewing(null)}
          onDone={() => { setReviewing(null); refreshActivities() }}
        />
      )}
    </div>
  )
}
