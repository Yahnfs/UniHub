import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

function Toast({ msg, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t) }, [onClose])
  return <div className={`toast toast-${type}`}>{msg}</div>
}

export default function ActivityDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const { user } = useAuth()
  const [activity, setActivity] = useState(null)
  const [myEnrollments, setMyEnrollments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [toast, setToast] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [topicInterest, setTopicInterest] = useState('')

  useEffect(() => {
    api.getActivity(id).then(setActivity).finally(() => setLoading(false))
    if (user && (user.user_type === 'calouro' || user.user_type === 'veterano')) {
      api.getMyEnrollments(user.id).then(setMyEnrollments).catch(() => {})
    }
  }, [id, user])

  const handleEnroll = async (e) => {
    e.preventDefault()
    if (!user) { setToast({ msg: 'Faça login para se inscrever', type: 'error' }); return }
    setSubmitting(true)
    try {
      await api.enroll({ activity_id: activity.id, topic_interest: topicInterest })
      setShowModal(false)
      setShowSuccess(true)
      api.getActivity(id).then(setActivity)
      api.getMyEnrollments(user.id).then(setMyEnrollments).catch(() => {})
    } catch (err) {
      setToast({ msg: err.message, type: 'error' })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="page-loader"><div className="spinner" /></div>
  if (!activity) return <div className="empty-state"><p>Atividade não encontrada</p></div>

  const isWeekly = !!activity.is_weekly
  const isOwner = user && activity.responsible_id === user.id && user.user_type !== 'admin'
  const alreadyEnrolled = myEnrollments.some(e => e.activity_id === activity.id)
  const slots = activity.max_slots - (activity.enrolled_count || 0)
  const isFull = slots <= 0
  const dateStr = isWeekly
    ? `Toda ${activity.weekday}`
    : new Date(activity.date + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })

  let buttonLabel = '✓ Participar desta Atividade'
  let buttonDisabled = false
  if (isOwner) {
    buttonLabel = 'Você é o responsável por esta atividade'
    buttonDisabled = true
  } else if (alreadyEnrolled) {
    buttonLabel = '✓ Você já está inscrito'
    buttonDisabled = true
  } else if (isFull) {
    buttonLabel = 'Vagas Esgotadas'
    buttonDisabled = true
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', padding: '0 0 60px' }}>
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}

      <div style={{
        background: 'linear-gradient(160deg, var(--bg2), var(--bg))',
        borderBottom: '1px solid var(--border)', padding: '24px 28px'
      }}>
        <div style={{ maxWidth: 760, margin: '0 auto' }}>
          <button onClick={() => nav(-1)} className="btn btn-ghost" style={{ marginBottom: 16, padding: '6px 14px', fontSize: '0.82rem' }}>
            ← Voltar
          </button>

          <div style={{
            width: '100%', height: 180, borderRadius: 16, marginBottom: 24,
            background: 'linear-gradient(135deg, var(--surface) 0%, var(--bg3) 100%)',
            border: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 48, opacity: 0.5
          }}>{isWeekly ? '🔁' : '📚'}</div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 20, flexWrap: 'wrap' }}>
            <div>
              {activity.activity_code && (
                <span style={{
                  fontFamily: 'monospace', fontSize: '0.8rem', fontWeight: 700,
                  padding: '3px 10px', borderRadius: 6, marginBottom: 8, display: 'inline-block',
                  background: 'rgba(0,212,255,0.1)', color: 'var(--cyan)', border: '1px solid rgba(0,212,255,0.3)'
                }}>{activity.activity_code}</span>
              )}
              {isWeekly && (
                <span className="badge" style={{ background: 'rgba(167,139,250,0.15)', color: '#a78bfa', borderColor: 'rgba(167,139,250,0.3)', marginLeft: 8 }}>
                  🔁 Evento Semanal
                </span>
              )}
              <h1 style={{
                fontFamily: 'var(--font-display)', fontWeight: 800,
                fontSize: 'clamp(1.4rem, 3vw, 1.9rem)', color: 'var(--text)', marginBottom: 8, marginTop: 6
              }}>{activity.title}</h1>
              <span className={`badge ${isFull ? 'badge-red' : 'badge-green'}`}>
                {isFull ? '✗ Vagas esgotadas' : `✓ ${slots} vagas disponíveis`}
              </span>
            </div>
            <div style={{
              textAlign: 'center', padding: '14px 24px',
              background: 'linear-gradient(135deg, rgba(0,212,255,0.1), rgba(0,85,255,0.1))',
              border: '1px solid rgba(0,212,255,0.2)', borderRadius: 12
            }}>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '2rem', color: 'var(--cyan)' }}>
                {activity.acc_hours}h
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>HORAS ACC</div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 760, margin: '0 auto', padding: '32px 28px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginBottom: 28 }}>
          {[
            { icon: isWeekly ? '🔁' : '📅', label: isWeekly ? 'Recorrência' : 'Data', value: dateStr },
            { icon: '🕐', label: 'Horário', value: `${activity.time_start} – ${activity.time_end}` },
            { icon: '📍', label: 'Local', value: activity.location },
            { icon: '👤', label: 'Responsável', value: activity.responsible_name },
            { icon: '👥', label: 'Inscrições', value: `${activity.enrolled_count || 0} / ${activity.max_slots}` },
          ].map(i => (
            <div key={i.label} className="card" style={{ padding: '14px 16px' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>
                {i.icon} {i.label}
              </div>
              <div style={{ fontSize: '0.88rem', color: 'var(--text)', fontWeight: 500, lineHeight: 1.4 }}>{i.value}</div>
            </div>
          ))}
        </div>

        {activity.linked_doubt_ids && (
          <div style={{ marginBottom: 20, padding: '12px 16px', background: 'rgba(244,114,182,0.08)', border: '1px solid rgba(244,114,182,0.2)', borderRadius: 10 }}>
            <span style={{ fontSize: '0.82rem', color: '#f472b6' }}>🔗 Relacionada às dúvidas: <strong>{activity.linked_doubt_ids}</strong></span>
          </div>
        )}

        {isOwner && (
          <div style={{ marginBottom: 20, padding: '12px 16px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 10 }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--green)' }}>⭐ Esta é uma atividade que você propôs. Você recebe {activity.acc_hours}h de ACC por esta proposta.</span>
          </div>
        )}

        <div className="card" style={{ padding: '24px', marginBottom: 24 }}>
          <div className="label" style={{ marginBottom: 12 }}>Descrição</div>
          <p style={{ color: 'var(--text-muted)', lineHeight: 1.75, fontSize: '0.9rem', whiteSpace: 'pre-line' }}>
            {activity.description}
          </p>
        </div>

        {!showSuccess ? (
          <button
            className={`btn ${buttonDisabled ? 'btn-ghost' : 'btn-primary'}`}
            style={{ width: '100%', justifyContent: 'center', padding: '16px', fontSize: '1rem', borderRadius: 12 }}
            disabled={buttonDisabled}
            onClick={() => { if (!user) { setToast({ msg: 'Faça login para se inscrever', type: 'error' }); return } setShowModal(true) }}
          >
            {buttonLabel}
          </button>
        ) : (
          <div style={{
            textAlign: 'center', padding: '32px',
            background: 'var(--green-dim)', border: '1px solid rgba(16,185,129,0.3)',
            borderRadius: 16, animation: 'fadeUp 0.3s ease'
          }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem', color: 'var(--green)', marginBottom: 6 }}>
              Inscrição realizada com sucesso!
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              Sua inscrição foi registrada. Acompanhe em "Minhas Inscrições".
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div className="modal-title">Confirmar Inscrição</div>
            <div style={{ padding: '14px 16px', background: 'var(--surface)', borderRadius: 10, marginBottom: 16, fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              <strong style={{ color: 'var(--text)' }}>{activity.title}</strong>
              <br />{isWeekly ? `Toda ${activity.weekday}` : activity.date} · {activity.time_start} – {activity.time_end}
              <br />{activity.location}
            </div>
            <form onSubmit={handleEnroll} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="label">Há algum tema que gostaria de ver? (opcional)</label>
                <textarea className="input" rows={3} placeholder="Opcional..."
                  style={{ resize: 'vertical' }}
                  value={topicInterest}
                  onChange={e => setTopicInterest(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }}
                  onClick={() => setShowModal(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2, justifyContent: 'center' }}
                  disabled={submitting}>
                  {submitting ? '...' : '✓ Confirmar Inscrição'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
