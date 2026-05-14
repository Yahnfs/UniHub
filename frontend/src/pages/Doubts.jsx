import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

export default function Doubts() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [doubts, setDoubts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showPost, setShowPost] = useState(false)
  const [form, setForm] = useState({ subject: '', content: '' })
  const [posting, setPosting] = useState(false)
  const [err, setErr] = useState('')
  const [success, setSuccess] = useState('')

  const load = () => {
    api.getDoubts().then(setDoubts).finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handlePost = async (e) => {
    e.preventDefault()
    if (!form.subject || !form.content) { setErr('Preencha todos os campos'); return }
    setErr(''); setPosting(true)
    try {
      const res = await api.postDoubt(form)
      setSuccess(`Dúvida postada! Código: ${res.doubt_code}`)
      setForm({ subject: '', content: '' })
      setShowPost(false)
      load()
      setTimeout(() => setSuccess(''), 5000)
    } catch (e) {
      setErr(e.message)
    } finally {
      setPosting(false)
    }
  }

  const timeAgo = (dt) => {
    const d = new Date(dt)
    const diff = (Date.now() - d) / 1000
    if (diff < 60) return 'agora há pouco'
    if (diff < 3600) return `${Math.floor(diff / 60)}min atrás`
    if (diff < 86400) return `${Math.floor(diff / 3600)}h atrás`
    return `${Math.floor(diff / 86400)}d atrás`
  }

  const canPost = user && (user.user_type === 'calouro' || user.user_type === 'veterano')
  const isVeteran = user && (user.user_type === 'veterano')

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 60 }}>
      <div style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)', padding: '36px 28px' }}>
        <div style={{ maxWidth: 860, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <span className="badge" style={{ background: 'rgba(244,114,182,0.15)', color: '#f472b6', borderColor: 'rgba(244,114,182,0.3)', marginBottom: 12, display: 'inline-block' }}>
                ❓ Mural de Dúvidas
              </span>
              <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', color: 'var(--text)', marginBottom: 8 }}>
                Dúvidas dos Calouros
              </h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', maxWidth: 520 }}>
                Espaço anônimo onde calouros postam suas dúvidas. Veteranos podem lê-las e propor atividades direcionadas.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {canPost && (
                <button className="btn btn-primary" onClick={() => { setShowPost(true); setErr('') }}>
                  + Postar Dúvida
                </button>
              )}
              {isVeteran && (
                <button className="btn btn-ghost" onClick={() => nav('/atividades/nova')}
                  style={{ borderColor: 'rgba(0,212,255,0.3)', color: 'var(--cyan)' }}>
                  ◉ Propor Atividade
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 860, margin: '0 auto', padding: '32px 28px' }}>
        {success && (
          <div style={{ background: 'var(--green-dim)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: 'var(--green)', fontSize: '0.875rem' }}>
            ✓ {success}
          </div>
        )}

        {!user && (
          <div style={{ background: 'rgba(244,114,182,0.08)', border: '1px solid rgba(244,114,182,0.2)', borderRadius: 12, padding: '16px 20px', marginBottom: 24, fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            ℹ️ As dúvidas são exibidas anonimamente. Faça login para postar ou propor atividades.
          </div>
        )}

        {isVeteran && (
          <div style={{ background: 'rgba(0,212,255,0.06)', border: '1px solid rgba(0,212,255,0.15)', borderRadius: 12, padding: '14px 18px', marginBottom: 24, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            💡 <strong style={{ color: 'var(--cyan)' }}>Dica para veteranos:</strong> Ao propor uma atividade, você pode vinculá-la a dúvidas usando os códigos (ex: DV-0001) para mostrar que ela foi criada pensando nessas necessidades.
          </div>
        )}

        {loading ? (
          <div className="page-loader"><div className="spinner" /></div>
        ) : doubts.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: 48 }}>🤔</div>
            <p>Nenhuma dúvida postada ainda</p>
            {canPost && <span>Seja o primeiro a compartilhar sua dúvida!</span>}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {doubts.map((d, i) => (
              <div key={d.id} className="card fade-up" style={{ padding: '20px 24px', animationDelay: `${i * 0.05}s` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {/* Anonymous avatar */}
                    <div style={{
                      width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                      background: 'linear-gradient(135deg, rgba(244,114,182,0.3), rgba(99,102,241,0.3))',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '1rem'
                    }}>🎭</div>
                    <div>
                      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text)', fontSize: '0.95rem' }}>
                        {d.subject}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>Calouro Anônimo · {timeAgo(d.created_at)}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{
                      fontFamily: 'monospace', fontSize: '0.78rem',
                      padding: '3px 10px', borderRadius: 6,
                      background: 'rgba(244,114,182,0.1)', color: '#f472b6',
                      border: '1px solid rgba(244,114,182,0.25)', fontWeight: 700
                    }}>{d.doubt_code}</span>
                  </div>
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: 1.7, paddingLeft: 46 }}>
                  {d.content}
                </p>
                {isVeteran && (
                  <div style={{ paddingLeft: 46, marginTop: 12 }}>
                    <button className="btn btn-ghost" onClick={() => nav('/atividades/nova')}
                      style={{ fontSize: '0.78rem', padding: '5px 12px', borderColor: 'rgba(0,212,255,0.2)', color: 'var(--cyan)' }}>
                      ↗ Propor atividade para esta dúvida
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showPost && (
        <div className="modal-overlay" onClick={() => setShowPost(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 480 }}>
            <div className="modal-title">Postar Dúvida</div>
            <div style={{ background: 'rgba(244,114,182,0.08)', border: '1px solid rgba(244,114,182,0.2)', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: '0.8rem', color: '#f472b6' }}>
              🎭 Sua dúvida será exibida anonimamente no mural.
            </div>
            {err && <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: 'var(--red)', fontSize: '0.85rem' }}>{err}</div>}
            <form onSubmit={handlePost} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="label">Assunto *</label>
                <input className="input" placeholder="Ex: Não entendi nada de ponteiros em C" value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))} required />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="label">Descreva sua dúvida *</label>
                <textarea className="input" rows={5} placeholder="Explique em detalhes o que está te confundindo..."
                  style={{ resize: 'vertical' }}
                  value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))} required />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setShowPost(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2, justifyContent: 'center' }} disabled={posting}>
                  {posting ? 'Postando...' : '📤 Publicar Dúvida'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
