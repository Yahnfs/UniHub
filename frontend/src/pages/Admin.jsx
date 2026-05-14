import { useState, useEffect } from 'react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

export default function Admin() {
  const { user } = useAuth()
  const [stats, setStats] = useState(null)
  const [professors, setProfessors] = useState([])
  const [tab, setTab] = useState('professors')
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ name: '', cpf: '', phone: '', areas: '', turmas: '', password: '', confirm: '' })
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const [success, setSuccess] = useState('')

  if (!user || user.user_type !== 'admin') {
    return (
      <div className="empty-state" style={{ marginTop: 80 }}>
        <div style={{ fontSize: 48 }}>🔒</div>
        <p>Acesso restrito</p>
        <span>Apenas administradores têm acesso a esta área.</span>
      </div>
    )
  }

  const load = () => {
    setLoading(true)
    Promise.all([api.getStats(), api.getProfessors()])
      .then(([s, p]) => { setStats(s); setProfessors(p) })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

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
      setTimeout(() => setSuccess(''), 3000)
    } catch (e) {
      setErr(e.message)
    } finally {
      setSaving(false)
    }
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
              { label: 'Pendentes', value: stats.pending_activities, color: 'var(--amber)' },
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

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className={`btn ${tab === 'professors' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ padding: '8px 16px', fontSize: '0.82rem' }}
              onClick={() => setTab('professors')}>
              Professores ({professors.length})
            </button>
          </div>
          <button className="btn btn-primary" onClick={() => { setShowAdd(true); setErr('') }}
            style={{ padding: '8px 18px', fontSize: '0.85rem' }}>
            + Adicionar Professor
          </button>
        </div>

        {loading ? (
          <div className="page-loader"><div className="spinner" /></div>
        ) : professors.length === 0 ? (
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
    </div>
  )
}
