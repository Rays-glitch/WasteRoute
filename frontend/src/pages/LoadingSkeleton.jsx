import './LoadingSkeleton.css'

function Bar({ className = '' }) {
  return <span className={`wr-skeleton ${className}`} aria-hidden="true" />
}

export default function LoadingSkeleton({ label = 'Loading WasteRoute' }) {
  return (
    <div className="wr-skeleton-screen" role="status" aria-label={label}>
      <span className="wr-sr-only">{label}…</span>
      <aside className="wr-skeleton-sidebar">
        <div className="wr-skeleton-brand"><Bar className="wr-sk-icon" /><div><Bar className="wr-sk-brand" /><Bar className="wr-sk-caption" /></div></div>
        <Bar className="wr-sk-nav" /><Bar className="wr-sk-nav" /><Bar className="wr-sk-nav" /><Bar className="wr-sk-nav" /><Bar className="wr-sk-nav" />
        <Bar className="wr-sk-side-card" />
      </aside>
      <main className="wr-skeleton-main">
        <header className="wr-skeleton-top"><div><Bar className="wr-sk-caption" /><Bar className="wr-sk-heading" /><Bar className="wr-sk-subheading" /></div><Bar className="wr-sk-avatar" /></header>
        <section className="wr-skeleton-hero"><div><Bar className="wr-sk-pill" /><Bar className="wr-sk-hero-title" /><Bar className="wr-sk-hero-line" /><Bar className="wr-sk-hero-line short" /><Bar className="wr-sk-button" /></div><Bar className="wr-sk-orb" /></section>
        <section className="wr-skeleton-level"><Bar className="wr-sk-level-icon" /><div className="wr-sk-level-copy"><Bar className="wr-sk-heading" /><Bar className="wr-sk-progress" /><Bar className="wr-sk-subheading" /></div><Bar className="wr-sk-points" /></section>
        <div className="wr-skeleton-section"><div><Bar className="wr-sk-caption" /><Bar className="wr-sk-heading" /></div><Bar className="wr-sk-link" /></div>
        <section className="wr-skeleton-missions"><article><Bar className="wr-sk-icon" /><Bar className="wr-sk-heading" /><Bar className="wr-sk-subheading" /><Bar className="wr-sk-subheading short" /></article><article><Bar className="wr-sk-icon" /><Bar className="wr-sk-heading" /><Bar className="wr-sk-subheading" /><Bar className="wr-sk-subheading short" /></article><article><Bar className="wr-sk-icon" /><Bar className="wr-sk-heading" /><Bar className="wr-sk-subheading" /><Bar className="wr-sk-subheading short" /></article></section>
        <section className="wr-skeleton-lower"><article><Bar className="wr-sk-heading" /><Bar className="wr-sk-row" /><Bar className="wr-sk-row" /><Bar className="wr-sk-row" /></article><article><Bar className="wr-sk-heading" /><Bar className="wr-sk-row" /><Bar className="wr-sk-row" /></article></section>
      </main>
    </div>
  )
}

export function SkeletonRows({ count = 3, label = 'Loading content' }) {
  return (
    <div className="wr-skeleton-rows" role="status" aria-label={label}>
      <span className="wr-sr-only">{label}…</span>
      {Array.from({ length: count }, (_, index) => <div className="wr-skeleton-row" key={index}><Bar className="wr-sk-icon" /><div><Bar className="wr-sk-heading" /><Bar className="wr-sk-subheading" /></div><Bar className="wr-sk-chip" /></div>)}
    </div>
  )
}
