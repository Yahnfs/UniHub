import { useState, useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { api } from '../services/api'

function RoleColor(role) {
  if (role === 'veterano') return '#00d4ff'
  if (role === 'admin') return '#f59e0b'
  if (role === 'professor') return '#a78bfa'
  return '#10b981'
}

function RoleLabel(role) {
  const map = { calouro: 'Calouro', veterano: 'Veterano', admin: 'Admin', professor: 'Professor' }
  return map[role] || role
}

// ── Login Modal ────────────────────────────────────────────
function LoginModal({ onClose, onSwitchRegister, onSwitchForgot }) {
  const { login } = useAuth()
  const [mode, setMode] = useState('student') // student | professor | admin
  const [form, setForm] = useState({ login: '', password: '', matricula: '', cpf: '' })
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleLogin = async (e) => {
    e.preventDefault()
    setErr(''); setLoading(true)
    try {
      let data
      if (mode === 'admin') {
        data = await api.loginAdmin({ login: form.login, password: form.password })
      } else if (mode === 'professor') {
        data = await api.loginProfessor({ cpf: form.cpf, password: form.password })
      } else {
        data = await api.loginStudent({ matricula: form.matricula, password: form.password })
      }
      const { token, ...userData } = data
      login(userData, token)
      onClose()
    } catch (e) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-title">Entrar no UniHub</div>

        {/* Mode tabs */}
        <div style={{ display: 'flex', gap: 6, marginBottom: 20, background: 'var(--surface)', borderRadius: 10, padding: 4 }}>
          {[['student', '🎓 Aluno'], ['professor', '📚 Professor'], ['admin', '⚙ Admin']].map(([k, lbl]) => (
            <button key={k} onClick={() => { setMode(k); setErr('') }}
              style={{
                flex: 1, padding: '7px 4px', borderRadius: 7, border: 'none', cursor: 'pointer',
                fontSize: '0.78rem', fontWeight: 600, fontFamily: 'var(--font-body)',
                background: mode === k ? 'var(--cyan)' : 'transparent',
                color: mode === k ? '#000' : 'var(--text-muted)',
                transition: 'var(--transition)'
              }}>{lbl}</button>
          ))}
        </div>

        {err && <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: 'var(--red)', fontSize: '0.85rem' }}>{err}</div>}

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mode === 'admin' && (
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Login</label>
              <input className="input" placeholder="Login de administrador" value={form.login} onChange={set('login')} />
            </div>
          )}
          {mode === 'professor' && (
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">CPF</label>
              <input className="input" placeholder="000.000.000-00" value={form.cpf} onChange={set('cpf')} />
            </div>
          )}
          {mode === 'student' && (
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Matrícula</label>
              <input className="input" placeholder="Ex: 2026001" value={form.matricula} onChange={set('matricula')} />
            </div>
          )}
          <div className="form-group" style={{ margin: 0 }}>
            <label className="label">Senha</label>
            <input className="input" type="password" placeholder="Sua senha" value={form.password} onChange={set('password')} />
          </div>
          {mode !== 'admin' && (
            <div style={{ textAlign: 'right', marginTop: -6 }}>
              <button type="button" onClick={() => onSwitchForgot(mode)} style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', fontSize: '0.78rem', fontFamily: 'var(--font-body)', textDecoration: 'underline' }}>
                Esqueci minha senha
              </button>
            </div>
          )}
          <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center', marginTop: 4 }} disabled={loading}>
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        {mode === 'student' && (
          <p style={{ textAlign: 'center', marginTop: 16, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            Não tem conta?{' '}
            <button onClick={onSwitchRegister} style={{ background: 'none', border: 'none', color: 'var(--cyan)', cursor: 'pointer', fontSize: '0.82rem', fontFamily: 'var(--font-body)' }}>
              Criar conta
            </button>
          </p>
        )}

        <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center', marginTop: 10 }} onClick={onClose}>Cancelar</button>
      </div>
    </div>
  )
}

// ── Register Modal ─────────────────────────────────────────
function RegisterModal({ onClose, onSwitchLogin }) {
  const { login } = useAuth()
  const [mode, setMode] = useState('calouro')
  const [professors, setProfessors] = useState([])
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [form, setForm] = useState({
    name: '', phone: '', cpf: '', birth_year: '', matricula: '', curso: '', periodo: '',
    professor_id: '', verification_token: '', password: '', confirm_password: ''
  })

  useEffect(() => {
    api.getProfessors().then(setProfessors).catch(() => {})
  }, [])

  const set = k => e => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleRegister = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirm_password) { setErr('Senhas não conferem'); return }
    if (!form.professor_id) { setErr('Selecione um professor responsável'); return }
    setErr(''); setLoading(true)
    try {
      const payload = {
        name: form.name, phone: form.phone, cpf: form.cpf,
        birth_year: parseInt(form.birth_year), matricula: form.matricula,
        curso: form.curso, periodo: parseInt(form.periodo),
        professor_id: parseInt(form.professor_id), password: form.password
      }
      if (mode === 'veterano') {
        if (!form.verification_token) { setErr('Insira o token de verificação do professor'); setLoading(false); return }
        payload.verification_token = form.verification_token
        await api.registerVeteran(payload)
      } else {
        await api.registerStudent(payload)
      }
      // auto-login after register
      const data = await api.loginStudent({ matricula: form.matricula, password: form.password })
      const { token, ...userData } = data
      login(userData, token)
      onClose()
    } catch (e) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  const periodioNum = parseInt(form.periodo) || 0

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
        <div className="modal-title">Criar Conta</div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 20, background: 'var(--surface)', borderRadius: 10, padding: 4 }}>
          {[['calouro', '🎓 Calouro'], ['veterano', '⭐ Veterano']].map(([k, lbl]) => (
            <button key={k} onClick={() => { setMode(k); setErr('') }}
              style={{
                flex: 1, padding: '7px', borderRadius: 7, border: 'none', cursor: 'pointer',
                fontSize: '0.82rem', fontWeight: 600, fontFamily: 'var(--font-body)',
                background: mode === k ? 'var(--cyan)' : 'transparent',
                color: mode === k ? '#000' : 'var(--text-muted)',
                transition: 'var(--transition)'
              }}>{lbl}</button>
          ))}
        </div>

        {mode === 'veterano' && (
          <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: '0.8rem', color: 'var(--amber)' }}>
            ⚠ Conta veterano exige estar no 4° período ou superior e possuir o token fornecido pelo professor.
          </div>
        )}

        {err && <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: 'var(--red)', fontSize: '0.85rem' }}>{err}</div>}

        <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
              <label className="label">Nome Completo *</label>
              <input className="input" placeholder="Seu nome completo" value={form.name} onChange={set('name')} required />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Telefone *</label>
              <input className="input" placeholder="(27) 99999-9999" value={form.phone} onChange={set('phone')} required />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">CPF *</label>
              <input className="input" placeholder="000.000.000-00" value={form.cpf} onChange={set('cpf')} required />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Ano de Nascimento *</label>
              <input className="input" type="number" placeholder="2000" min="1950" max="2015" value={form.birth_year} onChange={set('birth_year')} required />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Matrícula *</label>
              <input className="input" placeholder="2026001" value={form.matricula} onChange={set('matricula')} required />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Curso *</label>
              <input className="input" placeholder="ADS, Engenharia..." value={form.curso} onChange={set('curso')} required />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Período *</label>
              <input className="input" type="number" min="1" max="12" placeholder="1" value={form.periodo} onChange={set('periodo')} required />
              {mode === 'veterano' && periodioNum > 0 && periodioNum < 4 && (
                <span style={{ color: 'var(--red)', fontSize: '0.75rem' }}>Mínimo 4° período para veterano</span>
              )}
            </div>
            <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
              <label className="label">Professor Responsável *</label>
              <select className="input" value={form.professor_id} onChange={set('professor_id')} required style={{ cursor: 'pointer' }}>
                <option value="">Selecione...</option>
                {professors.map(p => (
                  <option key={p.id} value={p.id}>{p.name}{p.areas ? ` — ${p.areas}` : ''}</option>
                ))}
              </select>
            </div>
            {mode === 'veterano' && (
              <div className="form-group" style={{ margin: 0, gridColumn: '1/-1' }}>
                <label className="label">Token de Verificação do Professor *</label>
                <input className="input" placeholder="Código fornecido pelo professor" value={form.verification_token} onChange={set('verification_token')} style={{ textTransform: 'uppercase', letterSpacing: '0.15em' }} />
              </div>
            )}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Senha *</label>
              <input className="input" type="password" placeholder="Mínimo 6 caracteres" value={form.password} onChange={set('password')} required minLength={6} />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Confirmar Senha *</label>
              <input className="input" type="password" placeholder="Repita a senha" value={form.confirm_password} onChange={set('confirm_password')} required />
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center', marginTop: 4 }} disabled={loading}>
            {loading ? 'Criando conta...' : 'Criar Conta'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 14, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          Já tem conta?{' '}
          <button onClick={onSwitchLogin} style={{ background: 'none', border: 'none', color: 'var(--cyan)', cursor: 'pointer', fontSize: '0.82rem', fontFamily: 'var(--font-body)' }}>
            Fazer login
          </button>
        </p>
        <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center', marginTop: 6 }} onClick={onClose}>Cancelar</button>
      </div>
    </div>
  )
}

// ── Forgot Password Modal ───────────────────────────────────
function ForgotPasswordModal({ initialMode, onClose, onSwitchLogin }) {
  const [accountType, setAccountType] = useState(initialMode === 'professor' ? 'professor' : 'student')
  const [step, setStep] = useState(1) // 1 = request code, 2 = confirm new password
  const [identifier, setIdentifier] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [demoCode, setDemoCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const [success, setSuccess] = useState('')

  const handleRequest = async (e) => {
    e.preventDefault()
    if (!identifier) { setErr('Informe ' + (accountType === 'student' ? 'sua matrícula' : 'seu CPF')); return }
    setErr(''); setLoading(true)
    try {
      const res = await api.requestPasswordReset({ account_type: accountType, identifier })
      setDemoCode(res.demo_code || '')
      setStep(2)
    } catch (e) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleConfirm = async (e) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) { setErr('Senhas não conferem'); return }
    if (newPassword.length < 6) { setErr('A senha deve ter ao menos 6 caracteres'); return }
    if (!code) { setErr('Informe o código de verificação'); return }
    setErr(''); setLoading(true)
    try {
      await api.confirmPasswordReset({ account_type: accountType, identifier, code, new_password: newPassword })
      setSuccess('Senha redefinida com sucesso! Você já pode fazer login.')
      setTimeout(() => onSwitchLogin(), 1800)
    } catch (e) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 460 }}>
        <div className="modal-title">Recuperar Senha</div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 20, background: 'var(--surface)', borderRadius: 10, padding: 4 }}>
          {[['student', '🎓 Aluno'], ['professor', '📚 Professor']].map(([k, lbl]) => (
            <button key={k} disabled={step === 2} onClick={() => { setAccountType(k); setErr('') }}
              style={{
                flex: 1, padding: '7px 4px', borderRadius: 7, border: 'none', cursor: step === 2 ? 'default' : 'pointer',
                fontSize: '0.78rem', fontWeight: 600, fontFamily: 'var(--font-body)',
                background: accountType === k ? 'var(--cyan)' : 'transparent',
                color: accountType === k ? '#000' : 'var(--text-muted)',
                opacity: step === 2 ? 0.6 : 1,
                transition: 'var(--transition)'
              }}>{lbl}</button>
          ))}
        </div>

        {err && <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: 'var(--red)', fontSize: '0.85rem' }}>{err}</div>}
        {success && <div style={{ background: 'var(--green-dim)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 8, padding: '10px 14px', marginBottom: 14, color: 'var(--green)', fontSize: '0.85rem' }}>✓ {success}</div>}

        {step === 1 ? (
          <form onSubmit={handleRequest} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">{accountType === 'student' ? 'Matrícula' : 'CPF'}</label>
              <input className="input" placeholder={accountType === 'student' ? 'Ex: 2026001' : '000.000.000-00'}
                value={identifier} onChange={e => setIdentifier(e.target.value)} />
              <span style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: 4 }}>
                Enviaremos um código de verificação para o e-mail cadastrado nessa conta.
              </span>
            </div>
            <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center' }} disabled={loading}>
              {loading ? 'Enviando...' : 'Enviar código de verificação'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleConfirm} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {demoCode && (
              <div style={{ background: 'var(--amber-dim)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: 8, padding: '12px 14px', fontSize: '0.8rem', color: 'var(--amber)', lineHeight: 1.5 }}>
                ✉️ <strong>Ambiente de demonstração:</strong> nenhum servidor de e-mail está configurado. Seu código de verificação é:{' '}
                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '1.1rem', letterSpacing: '0.15em' }}>{demoCode}</span>
                <br />Em produção, este código seria enviado por e-mail.
              </div>
            )}
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Código de Verificação *</label>
              <input className="input" placeholder="000000" value={code} onChange={e => setCode(e.target.value)}
                style={{ letterSpacing: '0.2em', fontFamily: 'monospace' }} maxLength={6} />
              <span style={{ fontSize: '0.73rem', color: 'var(--text-dim)', marginTop: 4 }}>O código expira em 15 minutos.</span>
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Nova Senha *</label>
              <input className="input" type="password" placeholder="Mínimo 6 caracteres" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
            </div>
            <div className="form-group" style={{ margin: 0 }}>
              <label className="label">Confirmar Nova Senha *</label>
              <input className="input" type="password" placeholder="Repita a nova senha" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center' }} disabled={loading}>
              {loading ? 'Salvando...' : '✓ Redefinir Senha'}
            </button>
            <button type="button" className="btn btn-ghost" style={{ justifyContent: 'center' }} onClick={() => { setStep(1); setErr(''); setDemoCode('') }}>
              ← Solicitar novo código
            </button>
          </form>
        )}

        <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center', marginTop: 10 }} onClick={onClose}>Cancelar</button>
      </div>
    </div>
  )
}

// ── Navbar ────────────────────────────────────────────────
export default function Navbar() {
  const { user, logout } = useAuth()
  const [showLogin, setShowLogin] = useState(false)
  const [showRegister, setShowRegister] = useState(false)
  const [showUser, setShowUser] = useState(false)
  const [showForgot, setShowForgot] = useState(false)
  const [forgotMode, setForgotMode] = useState('student')
  const nav = useNavigate()

  const NAV_ITEMS = [
    { to: '/', label: 'Portal', icon: '⊞' },
    { to: '/veteranos', label: 'Mentores', icon: '◈' },
    { to: '/atividades', label: 'Atividades', icon: '◉' },
    { to: '/duvidas', label: 'Dúvidas', icon: '❓' },
  ]

  const extra = []
  if (user?.user_type === 'admin') extra.push({ to: '/admin', label: 'Admin', icon: '⚙' })
  if (user?.user_type === 'professor') extra.push({ to: '/professor', label: 'Painel', icon: '🎓' })

  const items = [...NAV_ITEMS, ...extra]

  return (
    <>
      <nav style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(10,15,30,0.94)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center',
        padding: '0 28px', height: 62, gap: 32
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginRight: 8 }}>
          <div style={{
            width: 34, height: 34, borderRadius: 9,
            background: 'linear-gradient(135deg, #00d4ff 0%, #0055ff 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, fontWeight: 800, color: 'white', fontFamily: 'var(--font-display)',
            boxShadow: '0 2px 12px rgba(0,212,255,0.3)'
          }}>U</div>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.1rem', color: 'var(--text)' }}>
            Uni<span style={{ color: 'var(--cyan)' }}>Hub</span>
          </span>
        </div>

        <div style={{ display: 'flex', gap: 4, flex: 1 }}>
          {items.map(item => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'}
              style={({ isActive }) => ({
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '6px 14px', borderRadius: 8,
                fontSize: '0.875rem', fontWeight: 500,
                color: isActive ? 'var(--cyan)' : 'var(--text-muted)',
                background: isActive ? 'var(--cyan-dim)' : 'transparent',
                border: `1px solid ${isActive ? 'rgba(0,212,255,0.2)' : 'transparent'}`,
                transition: 'var(--transition)'
              })}
            >
              <span style={{ fontSize: 12 }}>{item.icon}</span> {item.label}
            </NavLink>
          ))}
        </div>

        {user ? (
          <div style={{ position: 'relative' }}>
            <button onClick={() => setShowUser(v => !v)} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '6px 12px 6px 6px', background: 'var(--surface)',
              border: '1px solid var(--border)', borderRadius: 99, cursor: 'pointer',
              transition: 'var(--transition)'
            }}>
              <div style={{
                width: 30, height: 30, borderRadius: '50%',
                background: `linear-gradient(135deg, ${RoleColor(user.user_type)}, #0055ff)`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.8rem', fontWeight: 700, color: 'white'
              }}>
                {(user.name || 'A').split(' ').map(w => w[0]).slice(0, 2).join('')}
              </div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text)', lineHeight: 1.2 }}>
                  {(user.name || 'Admin').split(' ')[0]}
                </div>
                <div style={{ fontSize: '0.68rem', color: RoleColor(user.user_type), fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {RoleLabel(user.user_type)}
                </div>
              </div>
            </button>
            {showUser && (
              <div style={{
                position: 'absolute', right: 0, top: '100%', marginTop: 8,
                background: 'var(--bg2)', border: '1px solid var(--border)',
                borderRadius: 12, padding: 8, minWidth: 180,
                boxShadow: 'var(--shadow)', animation: 'fadeIn 0.15s ease'
              }}>
                <div style={{ padding: '8px 12px', fontSize: '0.78rem', color: 'var(--text-muted)', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
                  {user.matricula || user.cpf || 'Admin'}
                </div>
                {user.user_type !== 'admin' && user.user_type !== 'professor' && (
                  <button onClick={() => { nav('/perfil'); setShowUser(false) }}
                    className="btn btn-ghost"
                    style={{ width: '100%', justifyContent: 'flex-start', fontSize: '0.82rem', padding: '7px 12px' }}>
                    👤 Meu Perfil
                  </button>
                )}
                <button onClick={() => { logout(); setShowUser(false); nav('/') }}
                  className="btn btn-ghost"
                  style={{ width: '100%', justifyContent: 'flex-start', fontSize: '0.82rem', padding: '7px 12px', color: 'var(--red)' }}>
                  ↩ Sair
                </button>
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-ghost" style={{ padding: '8px 16px', fontSize: '0.875rem' }}
              onClick={() => { setShowRegister(false); setShowLogin(true) }}>
              Entrar
            </button>
            <button className="btn btn-primary" style={{ padding: '8px 18px', fontSize: '0.875rem' }}
              onClick={() => { setShowLogin(false); setShowRegister(true) }}>
              Cadastrar
            </button>
          </div>
        )}
      </nav>

      {showLogin && (
        <LoginModal
          onClose={() => setShowLogin(false)}
          onSwitchRegister={() => { setShowLogin(false); setShowRegister(true) }}
          onSwitchForgot={(mode) => { setShowLogin(false); setForgotMode(mode); setShowForgot(true) }}
        />
      )}
      {showRegister && (
        <RegisterModal
          onClose={() => setShowRegister(false)}
          onSwitchLogin={() => { setShowRegister(false); setShowLogin(true) }}
        />
      )}
      {showForgot && (
        <ForgotPasswordModal
          initialMode={forgotMode}
          onClose={() => setShowForgot(false)}
          onSwitchLogin={() => { setShowForgot(false); setShowLogin(true) }}
        />
      )}
    </>
  )
}
