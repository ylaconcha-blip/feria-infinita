import { useEffect, useState } from 'react';

export default function Intro({ onDismiss }) {
  const [visible, setVisible] = useState(true);

  const dismiss = () => {
    setVisible(false);
    setTimeout(onDismiss, 600);
  };

  useEffect(() => {
    const timer = setTimeout(dismiss, 4000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      onClick={dismiss}
      style={{
        position: 'fixed', inset: 0, zIndex: 9000,
        background: '#3F7A52',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column',
        cursor: 'pointer',
        opacity: visible ? 1 : 0,
        transition: 'opacity 0.6s ease',
      }}
    >
      <style>{`
        @keyframes spin-slow { to { transform: rotate(360deg); } }
        @keyframes blink-b {
          0%,100% { border-color: #F2D04B; color: #F2D04B; }
          50% { border-color: rgba(242,208,75,0.2); color: rgba(242,208,75,0.3); }
        }
      `}</style>

      <svg
        style={{ position: 'absolute', opacity: 0.06, width: '55vmin', height: '55vmin', animation: 'spin-slow 45s linear infinite' }}
        viewBox="0 0 200 200" fill="none"
      >
        <path d="M100,100 m0,-80 a80,80 0 1,1 -0.001,0 m0,16 a64,64 0 1,1 -0.001,0 m0,16 a48,48 0 1,1 -0.001,0 m0,16 a32,32 0 1,1 -0.001,0 m0,16 a16,16 0 1,1 -0.001,0" stroke="#F2D04B" strokeWidth="1.5"/>
      </svg>

      <div style={{
        fontFamily: 'var(--font-display)',
        fontSize: 'clamp(44px, 9vw, 88px)',
        color: '#FFF8E1',
        lineHeight: 0.88,
        textAlign: 'center',
        position: 'relative',
      }}>
        <span style={{ fontSize: '0.48em', display: 'block', color: '#F2D04B' }}>LA</span>
        FERIA
        <span style={{ color: '#F2D04B', display: 'block' }}>INFINITA</span>
      </div>

      <p style={{
        fontSize: '12px', letterSpacing: '0.25em', textTransform: 'uppercase',
        color: 'rgba(255,248,225,0.88)', marginTop: '22px', position: 'relative',
      }}>
        Mapa Sonoro · Abya Yala · Ferias Libres
      </p>

      <div style={{
        marginTop: '44px', position: 'relative',
        fontSize: '12px', letterSpacing: '0.3em', textTransform: 'uppercase',
        color: '#F2D04B', border: '1px solid #F2D04B',
        padding: '10px 28px',
        animation: 'blink-b 2s ease-in-out infinite',
        fontFamily: 'var(--font-ui)',
      }}>
        Click para explorar
      </div>
    </div>
  );
}