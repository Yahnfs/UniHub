import { useState, useEffect } from 'react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

const TECH_TAGS = [
  'Python', 'Java', 'JavaScript', 'TypeScript', 'React', 'Vue', 'Angular',
  'Node.js', 'Spring', 'Django', 'SQL', 'PostgreSQL', 'MySQL', 'MongoDB',
  'Docker', 'Kubernetes', 'AWS', 'Git', 'C', 'C++', 'C#', '.NET',
  'HTML', 'CSS', 'Tailwind', 'PHP', 'Laravel', 'Figma', 'Kotlin', 'Swift'
]

export default function Profile() {
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState('')
  const [err, setErr] = useState('')
  const [editBio, setEditBio] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [customTag, setCustomTag] = useState('')
  const [tags, setTags] = useState([])
  const [accSummary, setAccSummary] = useState(null)

  useEffect(() => {
    if (!user || (user.user_type !== 'calouro' && user.user_type !== 'veterano')) return
    api.getUser(user.id).then(p => {
      setProfile(p)
      setEditBio(p.bio || '')
      setEditPhone(p.phone || '')
      setTags(p.areas ? p.areas.split(',').filter(Boolean).map(t => t.trim()) : [])
    }).finally(() => setLoading(false))
    api.getAccSummary(user.id).then(setAccSummary).catch(() => {})
  }, [user])

  if (!user || (user.user_type !== 'calouro' && user.user_type !== 'veterano')) {
    return (
      <div className="empty-state" style={{ marginTop: 80 }}>
        <div style={{ fontSize: 48 }}>🔒</div>
        <p>Acesso restrito</p>
        <span>Faça login como aluno para acessar seu perfil.</span>
      </div>
    )
  }

  const toggleTag = (tag) => {
    setTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])
  }

  const addCustomTag = () => {
    const t = customTag.trim()
    if (t && !tags.includes(t)) { setTags(p => [...p, t]) }
    setCustomTag('')
  }

  const removeTag = (tag) => setTags(prev => prev.filter(t => t !== tag))

  const handleSave = async () => {
    setSaving(true); setErr(''); setSuccess('')
    try {
      await api.updateUser(user.id, {
        areas: tags.join(','),
        bio: editBio,
        phone: editPhone
      })
      setSuccess('Perfil atualizado com sucesso!')
      setTimeout(() => setSuccess(''), 3000)
    } catch (e) {
      setErr(e.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="page-loader"><div className="spinner" /></div>
  if (!profile) return null

  const RoleColor = user.user_type === 'veterano' ? '#00d4ff' : '#10b981'

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 60 }}>
      {/* Header */}
      <div style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)', padding: '40px 28px' }}>
        <div style={{ maxWidth: 760, margin: '0 auto', display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{
            width: 72, height: 72, borderRadius: '50%', flexShrink: 0,
            background: `linear-gradient(135deg, ${RoleColor}, #0055ff)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--font-display)', fontWeight: 800, color: 'white', fontSize: '1.6rem',
            boxShadow: `0 0 20px ${RoleColor}40`
          }}>
            {profile.name.split(' ').map(w => w[0]).slice(0, 2).join('')}
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.5rem', color: 'var(--text)', marginBottom: 4 }}>
              {profile.name}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className={`badge ${user.user_type === 'veterano' ? 'badge-cyan' : 'badge-green'}`}>
                {user.user_type === 'veterano' ? '⭐ Veterano' : '🎓 Calouro'}
              </span>
              <span className="badge badge-blue">{profile.curso} · {profile.periodo}° Período</span>
              <span className="badge" style={{ background: 'var(--surface)', color: 'var(--text-muted)' }}>
                Mat. {profile.matricula}
              </span>
              {profile.verified_by_professor_id && (
                <span className="badge badge-green">✓ Verificado</span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 760, margin: '0 auto', padding: '32px 28px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        {success && (
          <div style={{ background: 'var(--green-dim)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 10, padding: '12px 16px', color: 'var(--green)', fontSize: '0.875rem' }}>
            ✓ {success}
          </div>
        )}
        {err && (
          <div style={{ background: 'var(--red-dim)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 10, padding: '12px 16px', color: 'var(--red)', fontSize: '0.875rem' }}>
            {err}
          </div>
        )}

        {/* ACC Summary */}
        {accSummary && (
          <div className="card" style={{ padding: 24 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 16 }}>
              Horas ACC Conquistadas
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14 }}>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.8rem', color: 'var(--green)' }}>{accSummary.total}h</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: 2 }}>Total</div>
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.8rem', color: 'var(--cyan)' }}>{accSummary.as_participant}h</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: 2 }}>Como Participante</div>
              </div>
              {user.user_type === 'veterano' && (
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.8rem', color: '#a78bfa' }}>{accSummary.as_proposer}h</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 500, marginTop: 2 }}>Como Proponente</div>
                </div>
              )}
            </div>
            <p style={{ color: 'var(--text-dim)', fontSize: '0.78rem', marginTop: 14, lineHeight: 1.5 }}>
              As horas como participante são contabilizadas após a realização da atividade.
              {user.user_type === 'veterano' && ' As horas como proponente são creditadas assim que a atividade é aprovada pela coordenação.'}
            </p>
          </div>
        )}

        {/* Info card */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 16 }}>
            Informações da Conta
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14 }}>
            {[
              { label: 'CPF', value: profile.cpf },
              { label: 'Matrícula', value: profile.matricula },
              { label: 'Curso', value: profile.curso },
              { label: 'Período', value: `${profile.periodo}°` },
              { label: 'Ano de Nascimento', value: profile.birth_year },
            ].map(i => (
              <div key={i.label}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontWeight: 600, textTransform: 'uppercase', marginBottom: 3 }}>{i.label}</div>
                <div style={{ fontSize: '0.9rem', color: 'var(--text)' }}>{i.value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Phone */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14 }}>
            Telefone
          </div>
          <input className="input" placeholder="(27) 99999-9999" value={editPhone} onChange={e => setEditPhone(e.target.value)} style={{ maxWidth: 280 }} />
        </div>

        {/* Bio */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 14 }}>
            Descrição / Bio
          </div>
          <textarea className="input" rows={4} placeholder="Fale um pouco sobre você, seus interesses acadêmicos..."
            style={{ resize: 'vertical' }}
            value={editBio} onChange={e => setEditBio(e.target.value)} />
        </div>

        {/* Tags */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.85rem', color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>
            Linguagens & Tecnologias
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: 16 }}>
            Clique para adicionar ou remover tags. Suas tags ajudam outros alunos a te encontrar como mentor.
          </p>

          {/* Selected tags */}
          {tags.length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              {tags.map(tag => (
                <span key={tag} style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '5px 12px', borderRadius: 99,
                  background: 'rgba(0,212,255,0.15)', color: 'var(--cyan)',
                  border: '1px solid rgba(0,212,255,0.35)', fontSize: '0.82rem', fontWeight: 500
                }}>
                  {tag}
                  <button onClick={() => removeTag(tag)} style={{
                    background: 'none', border: 'none', color: 'var(--cyan)', cursor: 'pointer',
                    padding: 0, lineHeight: 1, fontSize: '0.9rem'
                  }}>×</button>
                </span>
              ))}
            </div>
          )}

          {/* Preset tags */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
            {TECH_TAGS.filter(t => !tags.includes(t)).map(tag => (
              <button key={tag} onClick={() => toggleTag(tag)}
                className="tag"
                style={{ cursor: 'pointer', opacity: 0.7 }}>
                + {tag}
              </button>
            ))}
          </div>

          {/* Custom tag */}
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="input" placeholder="Adicionar tecnologia customizada..." value={customTag}
              onChange={e => setCustomTag(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addCustomTag()}
              style={{ maxWidth: 280 }} />
            <button className="btn btn-ghost" onClick={addCustomTag} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
              + Adicionar
            </button>
          </div>
        </div>

        <button className="btn btn-primary" style={{ justifyContent: 'center', padding: '14px', fontSize: '1rem', borderRadius: 12 }}
          onClick={handleSave} disabled={saving}>
          {saving ? 'Salvando...' : '✓ Salvar Alterações'}
        </button>
      </div>
    </div>
  )
}
