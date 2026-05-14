import { useState, useEffect } from 'react'
import { api } from '../services/api'
import { useAuth } from '../contexts/AuthContext'

function MentoringModal({ veteran, user, onClose }) {
  const [form, setForm] = useState({ subject: '', message: '' })
  const [done, setDone] = useState(false)
  const [err, setErr] = useState('')

  const handleSend = async () => {
    if (!form.subject) { setErr('Informe o assunto'); return }
    try {
      await api.createMentoringRequest({
        veteran_id: veteran.id,
        freshman_id: user?.id || 0,
        freshman_name: user?.name || 'Visitante',
        subject: form.subject,
        message: form.message
      })
      setDone(true)
    } catch (e) { setErr(e.message) }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        {done ? (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: 52, marginBottom: 16 }}>🎉</div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem', color: 'var(--green)' }}>
              Solicitação enviada!
            </div>
            <p style={{ color: 'var(--text-muted)', marginTop: 8, fontSize: '0.875rem' }}>
              {veteran.name} receberá sua mensagem em breve.
            </p>
            <button className="btn btn-primary" style={{ marginTop: 20, width: '100%', justifyContent: 'center' }}
              onClick={onClose}>Fechar</button>
          </div>
        ) : (
          <>
            <div className="modal-title">Solicitar Mentoria com {veteran.name}</div>
            {err && <div style={{ color: 'var(--red)', fontSize: '0.85rem', marginBottom: 12, padding: '8px 12px', background: 'var(--red-dim)', borderRadius: 6 }}>{err}</div>}
            <div className="form-group">
              <label className="label">Assunto *</label>
              <input className="input" placeholder="Ex: Ajuda com consultas SQL complexas"
                value={form.subject} onChange={e => setForm(p => ({ ...p, subject: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="label">Mensagem</label>
              <textarea className="input" rows={4} placeholder="Descreva sua dúvida ou o que precisa de ajuda..."
                style={{ resize: 'vertical' }}
                value={form.message} onChange={e => setForm(p => ({ ...p, message: e.target.value }))}
              />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-ghost" style={{ flex: 1, justifyContent: 'center' }} onClick={onClose}>Cancelar</button>
              <button className="btn btn-primary" style={{ flex: 2, justifyContent: 'center' }} onClick={handleSend}>
                Enviar Solicitação
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function VeteranCard({ v, onContact }) {
  const areas = v.areas ? v.areas.split(',').filter(Boolean) : []
  return (
    <div className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
        <div style={{
          width: 48, height: 48, borderRadius: '50%', flexShrink: 0,
          background: 'linear-gradient(135deg, #00d4ff, #0055ff)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-display)', fontWeight: 800, color: 'white', fontSize: '1rem'
        }}>
          {v.name.split(' ').map(w => w[0]).slice(0, 2).join('')}
        </div>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text)', fontSize: '0.95rem' }}>{v.name}</div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{v.curso} · {v.periodo}º Período</div>
        </div>
      </div>

      {v.bio && (
        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>{v.bio}</p>
      )}

      {areas.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {areas.map(a => <span key={a} className="tag">{a}</span>)}
        </div>
      )}

      <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 'auto' }}
        onClick={() => onContact(v)}>
        Solicitar Mentoria
      </button>
    </div>
  )
}

export default function Veterans() {
  const [veterans, setVeterans] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const { user } = useAuth()

  useEffect(() => {
    api.getUsers('veterano').then(setVeterans).finally(() => setLoading(false))
  }, [])

  const filtered = veterans.filter(v =>
    v.name.toLowerCase().includes(search.toLowerCase()) ||
    v.areas.toLowerCase().includes(search.toLowerCase()) ||
    v.bio.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', padding: '0 0 60px' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(160deg, var(--bg2), var(--bg))',
        borderBottom: '1px solid var(--border)',
        padding: '40px 28px 32px'
      }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <span className="badge badge-blue" style={{ marginBottom: 12, display: 'inline-block' }}>◈ Rede de Mentores</span>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', marginBottom: 10, color: 'var(--text)' }}>
            Veteranos & Mentores
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginBottom: 24, maxWidth: 500 }}>
            Conecte-se com alunos mais experientes que podem te guiar nas dificuldades do curso.
          </p>
          <div style={{ position: 'relative', maxWidth: 480 }}>
            <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', opacity: 0.4 }}>⌕</span>
            <input className="input" style={{ paddingLeft: 40 }}
              placeholder="Buscar por nome, tecnologia (SQL, Java, React...)"
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 960, margin: '0 auto', padding: '36px 28px' }}>
        {loading ? (
          <div className="page-loader"><div className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: 48 }}>🔍</div>
            <p>Nenhum mentor encontrado</p>
            <span>Tente outro termo de busca</span>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 18 }}>
            {filtered.map((v, i) => (
              <div key={v.id} className="fade-up" style={{ animationDelay: `${i * 0.07}s` }}>
                <VeteranCard v={v} onContact={setSelected} />
              </div>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <MentoringModal veteran={selected} user={user} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}
