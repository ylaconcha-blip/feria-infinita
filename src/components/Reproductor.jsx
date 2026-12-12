import { useEffect, useRef, useState } from 'react';

const LIME = 'var(--acento)';

const fmt = (s) => {
  if (!Number.isFinite(s)) return '--:--';
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

// Reproductor propio: un solo audio suena a la vez en toda la página (evento 'feria-audio')
export default function Reproductor({ src, duracion, onPlay }) {
  const ref = useRef(null);
  const [sonando, setSonando] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(duracion || null);

  useEffect(() => {
    const pausarSiOtro = (e) => { if (e.detail !== ref.current) ref.current?.pause(); };
    window.addEventListener('feria-audio', pausarSiOtro);
    return () => window.removeEventListener('feria-audio', pausarSiOtro);
  }, []);

  const alternar = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => {}); else a.pause();
  };

  const saltarA = (fraccion) => {
    const a = ref.current;
    const total = Number.isFinite(a?.duration) ? a.duration : dur;
    if (!a || !total) return;
    a.currentTime = Math.max(0, Math.min(1, fraccion)) * total;
    setT(a.currentTime);
  };

  const alClickPista = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    saltarA((e.clientX - r.left) / r.width);
  };

  const alTeclado = (e) => {
    const a = ref.current;
    if (!a || !dur) return;
    if (e.key === 'ArrowRight') { a.currentTime = Math.min(dur, a.currentTime + 5); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { a.currentTime = Math.max(0, a.currentTime - 5); e.preventDefault(); }
  };

  const pct = dur ? Math.min(100, (t / dur) * 100) : 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <audio
        ref={ref} src={src} preload="none"
        onPlay={() => {
          setSonando(true);
          window.dispatchEvent(new CustomEvent('feria-audio', { detail: ref.current }));
          if (onPlay) onPlay();
        }}
        onPause={() => setSonando(false)}
        onEnded={() => { setSonando(false); setT(0); }}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => { if (Number.isFinite(e.currentTarget.duration)) setDur(e.currentTarget.duration); }}
      />
      <button
        type="button" onClick={alternar} aria-label={sonando ? 'Pausar' : 'Reproducir'}
        style={{
          width: 34, height: 34, borderRadius: '50%', border: 'none', cursor: 'pointer', flexShrink: 0,
          background: LIME, color: 'var(--crema)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0,
        }}
      >
        {sonando ? (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><rect x="1" y="0" width="3.5" height="12" /><rect x="7.5" y="0" width="3.5" height="12" /></svg>
        ) : (
          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" style={{ marginLeft: 2 }}><path d="M0 0l12 6-12 6z" /></svg>
        )}
      </button>
      <div
        role="slider" tabIndex={0} aria-label="Posición del audio"
        aria-valuemin={0} aria-valuemax={Math.round(dur || 0)} aria-valuenow={Math.round(t)}
        onClick={alClickPista} onKeyDown={alTeclado}
        style={{ flex: 1, height: 24, display: 'flex', alignItems: 'center', cursor: 'pointer' }}
      >
        <div style={{ width: '100%', height: 4, borderRadius: 2, background: 'rgba(26,26,26,0.18)', overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: LIME }} />
        </div>
      </div>
      <div style={{ fontSize: 12, color: 'var(--texto-muted)', fontVariantNumeric: 'tabular-nums', minWidth: 76, textAlign: 'right' }}>
        {fmt(t)} / {fmt(dur)}
      </div>
    </div>
  );
}
