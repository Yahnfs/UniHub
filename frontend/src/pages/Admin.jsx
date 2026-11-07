import { useState } from 'react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'
import { useLiveData } from '../hooks/useLiveData'

function FinalReviewModal({ activity, onClose, onDone }) {
  const [accHours, setAccHours] = useState(activity.acc_hours)
  const [submitting, setSubmitting] = useState(null)
  const [err, setErr] = useState('')

  const handleDecision = async (decision) => {
    if (decision === 'approve' && (accHours === '' || isNaN(accHours) || parseInt(accHours) < 0)) {
      setErr('Informe um valor de horas ACC válido')
      return
    }
    setErr(''); setSubmitting(decision)
    try {
      await api.adminReview(activity.id, parseInt(accHours) || 0, decision)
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
        <div className="modal-title">Aprovação Final</div>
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
          <div style={{ display: 'flex', gap: 18, marginBottom: 8, fontSize: '0.82rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>Sugestão do veterano: <strong style={{ color: 'var(--text-dim)' }}>{activity.original_acc_hours}h</strong></span>
            <span style={{ color: 'var(--text-muted)' }}>Avaliação do professor: <strong style={{ color: 'var(--cyan)' }}>{activity.acc_hours}h</strong></span>
          </div>
          <label className="label">Valor final de horas ACC *</label>
          <input className="input" type="number" min="0" max="100" value={accHours}
            onChange={e => setAccHours(e.target.value)} style={{ maxWidth: 140 }} />
          <span style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: 4 }}>
            Esta é a aprovação final. Após aprovar, a atividade fica visível para os alunos com este valor de ACC.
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
            {submitting === 'approve' ? '...' : '✓ Aprovar e Publicar'}
          </button>
        </div>
      </div>
    </div>
  )
}

const WEEKDAYS = ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo']

function WeeklyActivityModal({ onClose, onDone }) {
  const [form, setForm] = useState({
    title: '', description: '', weekday: WEEKDAYS[0], time_start: '', time_end: '',
    location: '', acc_hours: '', max_slots: ''
  })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title || !form.description || !form.time_start || !form.time_end || !form.location || !form.acc_hours || !form.max_slots) {
      setErr('Preencha todos os campos obrigatórios'); return
    }
    setErr(''); setSaving(true)
    try {
      await api.createWeeklyActivity({
        ...form,
        acc_hours: parseInt(form.acc_hours),
        max_slots: parseInt(form.max_slots),
      })
      onDone()
    } catch (e) {
      setErr(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
        <div className="modal-title">Novo Evento Semanal</div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: 16 }}>
          Eventos semanais ficam disponíveis permanentemente e se repetem todo período letivo.
        </p>
        {err && <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: 'var(--red)', fontSize: '0.85rem' }}>{err}</div>}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="label">Título *</label>
            <input className="input" placeholder="Ex: Plantão de Dúvidas de Cálculo" value={form.title} onChange={set('title')} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="label">Descrição *</label>
            <textarea className="input" rows={4} placeholder="Descreva o evento..." style={{ resize: 'vertical' }}
              value={form.description} onChange={set('description')} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Dia da Semana *</label>
              <select className="input" value={form.weekday} onChange={set('weekday')} style={{ cursor: 'pointer' }}>
                {WEEKDAYS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Início *</label>
              <input className="input" type="time" value={form.time_start} onChange={set('time_start')} />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Término *</label>
              <input className="input" type="time" value={form.time_end} onChange={set('time_end')} />
            </div>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="label">Local *</label>
            <input className="input" placeholder="Ex: Lab 3, Biblioteca..." value={form.location} onChange={set('location')} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Horas ACC *</label>
              <input className="input" type="number" min="0" max="40" value={form.acc_hours} onChange={set('acc_hours')} />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Vagas *</label>
              <input className="input" type="number" min="1" max="500" value={form.max_slots} onChange={set('max_slots')} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button type="button" className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" style={{ flex: 2, justifyContent: 'center' }} disabled={saving}>
              {saving ? 'Salvando...' : '✓ Criar Evento Semanal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function DeleteAccountModal({ account, onClose, onDone }) {
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState('')

  const accountType = account.account_type === 'professor' ? 'professor' : 'student'

  const handleDelete = async () => {
    if (!password) { setErr('Informe a senha de segurança'); return }
    setErr(''); setSubmitting(true)
    try {
      await api.deleteAccount(accountType, account.id, password)
      onDone()
    } catch (e) {
      setErr(e.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 440 }}>
        <div className="modal-title">⚠️ Excluir Conta</div>
        <div style={{ padding: '14px 16px', background: 'var(--surface)', borderRadius: 10, marginBottom: 16, fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          <strong style={{ color: 'var(--text)' }}>{account.name}</strong>
          <br />{account.email && <>✉️ {account.email}<br /></>}
          🪪 CPF: {account.cpf}
          {account.matricula && <><br />🎓 Matrícula: {account.matricula}</>}
        </div>

        <p style={{ color: 'var(--red)', fontSize: '0.85rem', lineHeight: 1.6, marginBottom: 16 }}>
          Esta ação é <strong>permanente</strong> e não pode ser desfeita. Todos os dados vinculados a esta conta (inscrições, sessões) também serão removidos.
        </p>

        {err && <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: 'var(--red)', fontSize: '0.85rem' }}>{err}</div>}

        <div className="form-group" style={{ margin: '0 0 18px' }}>
          <label className="label">Senha de segurança *</label>
          <input className="input" type="password" placeholder="Digite a senha de segurança"
            value={password} onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleDelete()} />
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>Cancelar</button>
          <button className="btn btn-danger" style={{ flex: 1.4, justifyContent: 'center' }}
            disabled={submitting} onClick={handleDelete}>
            {submitting ? '...' : '🗑️ Excluir Permanentemente'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Admin() {
  const { user } = useAuth()
  const [tab, setTab] = useState('approvals')
  const [showAdd, setShowAdd] = useState(false)
  const [showWeekly, setShowWeekly] = useState(false)
  const [reviewing, setReviewing] = useState(null)
  const [form, setForm] = useState({ name: '', cpf: '', phone: '', areas: '', turmas: '', password: '', confirm: '' })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const [success, setSuccess] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  if (!user || user.user_type !== 'admin') {
    return (
      <div className="empty-state" style={{ marginTop: 80 }}>
        <div style={{ fontSize: 48 }}>🔒</div>
        <p>Acesso restrito</p>
        <span>Apenas administradores têm acesso a esta área.</span>
      </div>
    )
  }

  // Dados principais (estatísticas, professores, atividades), com
  // revalidação automática — corrige a lentidão de propagação entre
  // veterano → professor → admin e o problema de "nenhuma atividade"
  // aparecer com dados desatualizados ao voltar para a página.
  const { data, loading, refresh: load } = useLiveData(
    () => Promise.all([api.getStats(), api.getProfessors(), api.getActivities()])
      .then(([s, p, a]) => ({ stats: s, professors: p, activities: a })),
    { intervalMs: 5000 }
  )
  const stats = data?.stats || null
  const professors = data?.professors || []
  const activities = data?.activities || []

  // Contas (aba separada), também com revalidação automática.
  const { data: accountsData, loading: accountsLoading, refresh: refreshAccounts } = useLiveData(
    () => api.getAllAccounts(),
    { intervalMs: 8000 }
  )
  const accounts = accountsData?.accounts || []

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleAddProfessor = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirm) { setErr('Senhas não conferem'); return }
    setErr(''); setSaving(true)
    try {
      await api.createProfessor({
        name: form.name, cpf: form.cpf, phone: form.phone,
        areas: form.areas, turmas: form.turmas, password: form.password
      })
      setSuccess('Professor cadastrado com sucesso!')
      setForm({ name: '', cpf: '', phone: '', areas: '', turmas: '', password: '', confirm: '' })
      setShowAdd(false)
      load()
      refreshAccounts()
      setTimeout(() => setSuccess(''), 3000)
    } catch (e) {
      setErr(e.message)
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (id) => {
    try {
      await api.toggleActivityActive(id)
      load()
    } catch (e) {
      alert(e.message)
    }
  }

  const pendingAdmin = activities.filter(a => a.status === 'pending_admin' && !a.is_weekly)
  const approved = activities.filter(a => a.status === 'approved' && !a.is_weekly)
  const rejected = activities.filter(a => a.status === 'rejected' && !a.is_weekly)
  const weekly = activities.filter(a => a.is_weekly)

  const StatusBadge = ({ status }) => {
    const map = {
      pending_professor: ['badge-amber', 'Com Professor'],
      pending_admin: ['badge-blue', 'Aguardando você'],
      approved: ['badge-green', 'Aprovada'],
      rejected: ['badge-red', 'Recusada'],
    }
    const [cls, label] = map[status] || ['badge-blue', status]
    return <span className={`badge ${cls}`}>{label}</span>
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 60 }}>
      <div style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)', padding: '36px 28px' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
          <span className="badge badge-amber" style={{ marginBottom: 12, display: 'inline-block' }}>⚙ Painel Administrativo</span>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.9rem', color: 'var(--text)' }}>
            Administração UniHub
          </h1>
        </div>
      </div>

      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 28px' }}>
        {success && (
          <div style={{ background: 'var(--green-dim)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 10, padding: '12px 16px', marginBottom: 20, color: 'var(--green)', fontSize: '0.875rem' }}>
            ✓ {success}
          </div>
        )}

        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14, marginBottom: 32 }}>
            {[
              { label: 'Atividades Ativas', value: stats.total_activities, color: 'var(--cyan)' },
              { label: 'Aguardando Você', value: stats.pending_admin, color: 'var(--amber)' },
              { label: 'Alunos', value: stats.total_users, color: '#3b82f6' },
              { label: 'Veteranos', value: stats.total_veterans, color: '#00d4ff' },
              { label: 'Professores', value: stats.total_professors, color: '#a78bfa' },
              { label: 'Dúvidas', value: stats.total_doubts, color: '#f472b6' },
            ].map(s => (
              <div key={s.label} className="card" style={{ padding: '18px 20px' }}>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.8rem', color: s.color }}>{s.value}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button className={`btn ${tab === 'approvals' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '8px 16px', fontSize: '0.82rem' }}
              onClick={() => setTab('approvals')}>
              Aprovação Final ({pendingAdmin.length})
            </button>
            <button className={`btn ${tab === 'approved' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '8px 16px', fontSize: '0.82rem' }}
              onClick={() => setTab('approved')}>
              Aprovadas ({approved.length})
            </button>
            <button className={`btn ${tab === 'rejected' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '8px 16px', fontSize: '0.82rem' }}
              onClick={() => setTab('rejected')}>
              Recusadas ({rejected.length})
            </button>
            <button className={`btn ${tab === 'weekly' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '8px 16px', fontSize: '0.82rem' }}
              onClick={() => setTab('weekly')}>
              Eventos Semanais ({weekly.length})
            </button>
            <button className={`btn ${tab === 'professors' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '8px 16px', fontSize: '0.82rem' }}
              onClick={() => setTab('professors')}>
              Professores ({professors.length})
            </button>
            <button className={`btn ${tab === 'accounts' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '8px 16px', fontSize: '0.82rem' }}
              onClick={() => setTab('accounts')}>
              👤 Contas ({accounts.length})
            </button>
          </div>
          {tab === 'weekly' ? (
            <button className="btn btn-primary" onClick={() => setShowWeekly(true)}
              style={{ padding: '8px 18px', fontSize: '0.85rem' }}>
              + Novo Evento Semanal
            </button>
          ) : tab === 'professors' ? (
            <button className="btn btn-primary" onClick={() => { setShowAdd(true); setErr('') }}
              style={{ padding: '8px 18px', fontSize: '0.85rem' }}>
              + Adicionar Professor
            </button>
          ) : null}
        </div>

        {loading ? (
          <div className="page-loader"><div className="spinner" /></div>
        ) : tab === 'accounts' ? (
          accountsLoading ? (
            <div className="page-loader"><div className="spinner" /></div>
          ) : accounts.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: 48 }}>👤</div>
              <p>Nenhuma conta cadastrada</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 10, padding: '12px 16px', marginBottom: 4, fontSize: '0.82rem', color: 'var(--red)' }}>
                ⚠️ A exclusão de uma conta é permanente e exige a senha de segurança do sistema.
              </div>
              {accounts.map(acc => (
                <div key={`${acc.account_type}-${acc.id}`} className="card" style={{ padding: '16px 20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text)' }}>{acc.name}</span>
                        <span className="badge" style={{
                          background: acc.role === 'veterano' ? 'rgba(0,212,255,0.12)' : acc.role === 'professor' ? 'rgba(167,139,250,0.15)' : 'rgba(16,185,129,0.12)',
                          color: acc.role === 'veterano' ? 'var(--cyan)' : acc.role === 'professor' ? '#a78bfa' : 'var(--green)',
                          borderColor: 'transparent', fontSize: '0.68rem'
                        }}>
                          {acc.role === 'veterano' ? 'Veterano' : acc.role === 'professor' ? 'Professor' : 'Calouro'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                        {acc.email && <span>✉️ {acc.email}</span>}
                        <span>🪪 CPF: {acc.cpf}</span>
                        {acc.matricula && <span>🎓 Matrícula: {acc.matricula}</span>}
                        {acc.curso && <span>📚 {acc.curso} · {acc.periodo}º período</span>}
                        {acc.areas && <span>🏷️ {acc.areas}</span>}
                      </div>
                    </div>
                    <button className="btn btn-danger" style={{ padding: '7px 14px', fontSize: '0.78rem', flexShrink: 0 }}
                      onClick={() => setDeleteTarget(acc)}>
                      🗑️ Excluir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : tab === 'professors' ? (
          professors.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: 48 }}>👩‍🏫</div>
              <p>Nenhum professor cadastrado</p>
              <span>Adicione professores para que alunos possam se registrar.</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {professors.map(p => (
                <div key={p.id} className="card" style={{ padding: '20px 24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text)', fontSize: '1rem', marginBottom: 6 }}>
                        {p.name}
                      </div>
                      {p.areas && (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                          {p.areas.split(',').filter(Boolean).map(a => (
                            <span key={a} className="tag" style={{ background: 'rgba(167,139,250,0.15)', color: '#a78bfa', borderColor: 'rgba(167,139,250,0.3)' }}>{a.trim()}</span>
                          ))}
                        </div>
                      )}
                      {p.turmas && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          📋 <span style={{ color: 'var(--text-dim)' }}>{p.turmas}</span>
                        </div>
                      )}
                    </div>
                    <span className="badge badge-blue" style={{ fontSize: '0.72rem' }}>ID #{p.id}</span>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : tab === 'weekly' ? (
          weekly.length === 0 ? (
            <div className="empty-state">
              <div style={{ fontSize: 48 }}>🗓️</div>
              <p>Nenhum evento semanal cadastrado</p>
              <span>Crie eventos que se repetem toda semana e nunca saem do calendário.</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {weekly.map(a => (
                <div key={a.id} className="card" style={{ padding: '20px 24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text)' }}>{a.title}</span>
                        <span className="badge" style={{ background: 'rgba(0,212,255,0.1)', color: 'var(--cyan)', borderColor: 'rgba(0,212,255,0.3)', fontFamily: 'monospace', fontSize: '0.78rem' }}>
                          {a.activity_code}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 8 }}>{a.description}</div>
                      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                        <span>🔁 {a.weekday}</span>
                        <span>🕐 {a.time_start} – {a.time_end}</span>
                        <span>📍 {a.location}</span>
                        <span>⏱ {a.acc_hours}h ACC</span>
                        <span>👥 {a.enrolled_count || 0}/{a.max_slots}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          (tab === 'approvals' ? pendingAdmin : tab === 'approved' ? approved : rejected).length === 0 ? (
            <div className="empty-state"><p>Nenhuma atividade neste status</p></div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {tab === 'approvals' && (
                <div style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 10, padding: '12px 16px', marginBottom: 4, fontSize: '0.82rem', color: 'var(--amber)' }}>
                  ℹ️ Estas propostas já foram avaliadas pelo professor responsável. Defina o valor final de horas ACC e aprove para publicar.
                </div>
              )}
              {(tab === 'approvals' ? pendingAdmin : tab === 'approved' ? approved : rejected).map(a => (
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
                        <span>⏱ {a.acc_hours}h ACC{tab === 'approvals' ? ` (sugestão original: ${a.original_acc_hours}h)` : ''}</span>
                        <span>👥 {a.enrolled_count || 0}/{a.max_slots}</span>
                      </div>
                      {a.linked_doubt_ids && (
                        <div style={{ marginTop: 8, fontSize: '0.78rem', color: '#f472b6' }}>
                          🔗 Dúvidas vinculadas: {a.linked_doubt_ids}
                        </div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexShrink: 0, flexWrap: 'wrap' }}>
                      {tab === 'approvals' && (
                        <button className="btn btn-primary"
                          style={{ padding: '8px 16px', fontSize: '0.82rem' }}
                          onClick={() => setReviewing(a)}>
                          🔍 Avaliar
                        </button>
                      )}
                      {tab === 'approved' && (
                        <button className="btn btn-ghost"
                          style={{ padding: '8px 16px', fontSize: '0.82rem' }}
                          onClick={() => handleToggle(a.id)}>
                          Desativar
                        </button>
                      )}
                      {tab === 'rejected' && a.approved_by_admin === 1 && (
                        <button className="btn btn-success"
                          style={{ padding: '8px 16px', fontSize: '0.82rem' }}
                          onClick={() => handleToggle(a.id)}>
                          Reativar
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

      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="modal-title">Adicionar Professor</div>
            {err && <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: 'var(--red)', fontSize: '0.85rem' }}>{err}</div>}
            <form onSubmit={handleAddProfessor} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                  <label className="label">Nome Completo *</label>
                  <input className="input" placeholder="Nome do professor" value={form.name} onChange={set('name')} required />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="label">CPF *</label>
                  <input className="input" placeholder="000.000.000-00" value={form.cpf} onChange={set('cpf')} required />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="label">Número de Contato *</label>
                  <input className="input" placeholder="(27) 99999-9999" value={form.phone} onChange={set('phone')} required />
                </div>
                <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                  <label className="label">Área(s) da Disciplina</label>
                  <input className="input" placeholder="Ex: Tecnologia, Matemática, Banco de Dados" value={form.areas} onChange={set('areas')} />
                  <span style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: 4 }}>Separe múltiplas áreas com vírgula</span>
                </div>
                <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                  <label className="label">Turmas Responsável</label>
                  <input className="input" placeholder="Ex: 3° período Eng. Software, 2° período ADS" value={form.turmas} onChange={set('turmas')} />
                  <span style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: 4 }}>Separe múltiplas turmas com vírgula</span>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="label">Senha *</label>
                  <input className="input" type="password" placeholder="Senha de acesso" value={form.password} onChange={set('password')} required minLength={6} />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="label">Confirmar Senha *</label>
                  <input className="input" type="password" placeholder="Repita a senha" value={form.confirm} onChange={set('confirm')} required />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button type="button" className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setShowAdd(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2, justifyContent: 'center' }} disabled={saving}>
                  {saving ? 'Salvando...' : '✓ Cadastrar Professor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {reviewing && (
        <FinalReviewModal
          activity={reviewing}
          onClose={() => setReviewing(null)}
          onDone={() => { setReviewing(null); setSuccess('Atividade processada com sucesso!'); load(); setTimeout(() => setSuccess(''), 3000) }}
        />
      )}

      {showWeekly && (
        <WeeklyActivityModal
          onClose={() => setShowWeekly(false)}
          onDone={() => { setShowWeekly(false); setSuccess('Evento semanal criado com sucesso!'); load(); setTimeout(() => setSuccess(''), 3000) }}
        />
      )}

      {deleteTarget && (
        <DeleteAccountModal
          account={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onDone={() => {
            setDeleteTarget(null)
            setSuccess('Conta excluída com sucesso.')
            refreshAccounts()
            load()
            setTimeout(() => setSuccess(''), 3000)
          }}
        />
      )}
    </div>
  )
}
