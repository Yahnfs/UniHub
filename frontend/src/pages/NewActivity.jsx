import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

export default function NewActivity() {
  const { user } = useAuth()
  const nav = useNavigate()
  const [doubts, setDoubts] = useState([])
  const [form, setForm] = useState({
    title: '', description: '', date: '', time_start: '', time_end: '',
    location: '', acc_hours: '', max_slots: '', linked_doubt_ids: ''
  })
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    api.getDoubts().then(setDoubts).catch(() => {})
  }, [])

  if (!user || (user.user_type !== 'veterano' && user.user_type !== 'admin')) {
    return (
      <div className="empty-state" style={{ marginTop: 80 }}>
        <div style={{ fontSize: 48 }}>🔒</div>
        <p>Acesso restrito</p>
        <span>Apenas veteranos e administradores podem propor atividades.</span>
      </div>
    )
  }

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title || !form.date || !form.location || !form.acc_hours || !form.max_slots) {
      setErr('Preencha todos os campos obrigatórios.'); return
    }
    setLoading(true); setErr('')
    try {
      await api.createActivity({
        ...form,
        acc_hours: parseInt(form.acc_hours),
        max_slots: parseInt(form.max_slots),
      })
      nav('/atividades')
    } catch (e) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', padding: '40px 28px 80px' }}>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <button onClick={() => nav(-1)} className="btn btn-ghost" style={{ marginBottom: 24 }}>← Voltar</button>

        <div style={{ marginBottom: 28 }}>
          <span className="badge badge-amber" style={{ marginBottom: 12, display: 'inline-block' }}>Nova Proposta</span>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.8rem', color: 'var(--text)', marginBottom: 6 }}>
            Propor Atividade
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Sua proposta será revisada por um professor antes de ser publicada no mural.
          </p>
        </div>

        {err && (
          <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: 'var(--red)', fontSize: '0.875rem' }}>
            {err}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Informações Gerais
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Título *</label>
              <input className="input" placeholder="Ex: Grupo de Estudos de React" value={form.title} onChange={set('title')} />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Descrição *</label>
              <textarea className="input" rows={5} placeholder="Descreva os objetivos, dinâmica e quem se beneficia desta atividade..."
                style={{ resize: 'vertical' }} value={form.description} onChange={set('description')} />
            </div>
          </div>

          <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Data e Local
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                <label className="label">Data *</label>
                <input className="input" type="date" value={form.date} onChange={set('date')} />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="label">Início</label>
                <input className="input" type="time" value={form.time_start} onChange={set('time_start')} />
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="label">Término</label>
                <input className="input" type="time" value={form.time_end} onChange={set('time_end')} />
              </div>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Local *</label>
              <input className="input" placeholder="Ex: UNISALES - Biblioteca, Lab 3..." value={form.location} onChange={set('location')} />
            </div>
          </div>

          <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Recompensas e Vagas
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="label">Horas ACC (sugestão) *</label>
                <input className="input" type="number" min="1" max="40" placeholder="10" value={form.acc_hours} onChange={set('acc_hours')} />
                <span style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: 4 }}>
                  Este é apenas um valor sugerido. O professor avaliará o escopo da proposta e poderá ajustar este valor; a coordenação fará a aprovação final.
                </span>
              </div>
              <div className="form-group" style={{ margin: 0 }}>
                <label className="label">Vagas *</label>
                <input className="input" type="number" min="1" max="200" placeholder="20" value={form.max_slots} onChange={set('max_slots')} />
              </div>
            </div>
          </div>

          {/* Link to doubts */}
          <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', color: '#f472b6', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              🔗 Vincular a Dúvidas (Opcional)
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
              Se esta atividade foi inspirada por dúvidas do mural, insira os códigos para vinculá-la.
            </p>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Códigos de Dúvidas</label>
              <input className="input" placeholder="Ex: DV-0001, DV-0002, DV-0005"
                value={form.linked_doubt_ids} onChange={set('linked_doubt_ids')} />
              <span style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: 4 }}>Separe múltiplos códigos com vírgula</span>
            </div>
            {doubts.length > 0 && (
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', marginBottom: 8 }}>Dúvidas recentes no mural:</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
                  {doubts.slice(0, 8).map(d => (
                    <button key={d.id} type="button"
                      onClick={() => {
                        const codes = form.linked_doubt_ids ? form.linked_doubt_ids.split(',').map(c => c.trim()).filter(Boolean) : []
                        if (!codes.includes(d.doubt_code)) {
                          setForm(p => ({ ...p, linked_doubt_ids: [...codes, d.doubt_code].join(', ') }))
                        }
                      }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px',
                        background: form.linked_doubt_ids.includes(d.doubt_code) ? 'rgba(244,114,182,0.1)' : 'var(--surface)',
                        border: `1px solid ${form.linked_doubt_ids.includes(d.doubt_code) ? 'rgba(244,114,182,0.35)' : 'var(--border)'}`,
                        borderRadius: 8, cursor: 'pointer', textAlign: 'left',
                        transition: 'var(--transition)'
                      }}>
                      <span style={{ fontFamily: 'monospace', fontSize: '0.75rem', color: '#f472b6', fontWeight: 700, flexShrink: 0 }}>{d.doubt_code}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.subject}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div style={{
            background: 'var(--amber-dim)', border: '1px solid rgba(245,158,11,0.25)',
            borderRadius: 10, padding: '12px 16px', fontSize: '0.82rem', color: 'var(--amber)'
          }}>
            ℹ️ Responsável: <strong>{user.name}</strong> — sua proposta seguirá um fluxo de aprovação: 1) avaliação do professor responsável (que pode ajustar as horas ACC), e 2) aprovação final da coordenação, que então publicará a atividade.
            {user.user_type === 'veterano' && (
              <> Como veterano proponente, você também recebe as horas ACC definidas para esta atividade após sua aprovação final.</>
            )}
          </div>

          <button type="submit" className="btn btn-primary"
            style={{ justifyContent: 'center', padding: '14px', fontSize: '1rem', borderRadius: 12 }}
            disabled={loading}>
            {loading ? 'Enviando...' : '✓ Enviar Proposta'}
          </button>
        </form>
      </div>
    </div>
  )
}
