import { useNavigate } from 'react-router-dom'

const TOPIC_COLORS = {
  SQL: '#00d4ff', Java: '#f59e0b', Python: '#10b981',
  React: '#3b82f6', JavaScript: '#facc15', Docker: '#38bdf8',
  Spring: '#4ade80', CSS: '#e879f9', Git: '#fb7185',
}

export default function ActivityCard({ activity: a, style }) {
  const nav = useNavigate()
  const slots = a.max_slots - (a.enrolled_count || 0)
  const isFull = slots <= 0

  return (
    <div
      className="card fade-up"
      style={{
        padding: 0, overflow: 'hidden', cursor: 'pointer',
        display: 'flex', flexDirection: 'column',
        ...style
      }}
      onClick={() => nav(`/atividades/${a.id}`)}
    >
      {/* Top accent */}
      <div style={{
        height: 3,
        background: isFull
          ? 'linear-gradient(90deg, #6b7280, #9ca3af)'
          : 'linear-gradient(90deg, #00d4ff, #0055ff)'
      }} />

      <div style={{ padding: '18px 20px', flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <h3 style={{
            fontFamily: 'var(--font-display)', fontWeight: 700,
            fontSize: '0.95rem', color: 'var(--text)', lineHeight: 1.3, flex: 1
          }}>{a.title}</h3>
          <span className={`badge ${isFull ? 'badge-red' : 'badge-cyan'}`}
            style={{ flexShrink: 0, fontSize: '0.65rem' }}>
            {isFull ? 'Lotado' : `${slots} vagas`}
          </span>
        </div>

        {/* Info rows */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {[
            { icon: a.is_weekly ? '🔁' : '📅', text: a.is_weekly ? `Toda ${a.weekday}` : new Date(a.date + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) },
            { icon: '📍', text: a.location },
            { icon: '👤', text: a.responsible_name },
          ].map(r => (
            <div key={r.icon} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              <span style={{ fontSize: 13 }}>{r.icon}</span>
              <span style={{ lineHeight: 1.3 }}>{r.text}</span>
            </div>
          ))}
        </div>

        {/* ACC Hours */}
        <div style={{
          marginTop: 'auto',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '10px 12px',
          background: 'var(--bg3)', borderRadius: 8,
          border: '1px solid var(--border)'
        }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500 }}>Horas ACC</span>
          <span style={{
            fontFamily: 'var(--font-display)', fontWeight: 800,
            fontSize: '1.1rem', color: 'var(--cyan)'
          }}>{a.acc_hours}h</span>
        </div>
      </div>
    </div>
  )
}
