import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import proyectoMarkdown from '../data/proyecto.md?raw';
import { useEffect } from 'react';

function Proyecto() {
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://public.flourish.studio/resources/embed.js';
    script.async = true;
    document.head.appendChild(script);
    return () => document.head.removeChild(script);
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--fondo)', paddingTop: '52px' }}>
      <style>{`
        .pmd h1, .pmd h2, .pmd h3, .pmd h4, .pmd h5, .pmd h6 {
          font-family: var(--font-display) !important;
          font-style: normal !important;
          color: #D3382B !important;
          margin-top: 2rem;
          margin-bottom: 0.8rem;
          letter-spacing: 0.04em;
        }
        .pmd h4 em, .pmd h4 i, .pmd h5 em, .pmd h5 i {
          font-style: normal !important;
          color: #D3382B !important;
        }
        .pmd p { color: #1A1A1A !important; font-size: 15px; line-height: 1.8; margin-bottom: 1.2rem; font-family: var(--font-ui); }
        .pmd strong, .pmd b { color: #D3382B !important; }
        .pmd a { color: #D3382B !important; text-decoration: none; border-bottom: 1px solid rgba(26,26,26,0.3); }
        .pmd blockquote { border-left: 2px solid #D3382B; padding: 12px 20px; background: #FFF8E1; margin: 1.5rem 0; color: rgba(26,26,26,0.7); font-style: italic; font-family: var(--font-serif); }
        .pmd img { border-radius: 3px; border: 1px solid rgba(26,26,26,0.2); max-width: 100%; }
        .pmd ul, .pmd ol { padding-left: 1.5rem; margin-bottom: 1.2rem; }
        .pmd li { color: #1A1A1A; font-size: 15px; line-height: 1.8; margin-bottom: 0.4rem; font-family: var(--font-ui); }
        .pmd hr { border: none; border-top: 1px solid rgba(26,26,26,0.15); margin: 2rem 0; }
        .pmd div { color: #1A1A1A; }
      `}</style>

      <div style={{ maxWidth: '700px', margin: '0 auto', padding: '48px 24px 80px' }}>
        <div style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(32px, 6vw, 56px)',
          color: '#1A1A1A',
          lineHeight: 0.9,
          marginBottom: '48px',
          letterSpacing: '0.02em',
        }}>
          EL <span style={{ color: '#D3382B' }}>PROYECTO</span>
        </div>

        <div className="pmd">
          <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]}>
            {proyectoMarkdown}
          </ReactMarkdown>
        </div>

        <figure style={{
          margin: '56px auto 0', maxWidth: 380, background: '#FFF8E1', padding: 8,
          border: '2px solid #1A1A1A', boxShadow: '4px 4px 0 #1A1A1A',
        }}>
          <img
            src={`${import.meta.env.BASE_URL}proyecto/radio-feria.jpg`}
            alt="Hombre sosteniendo una radio Grundig antigua sobre ropa y objetos usados en una feria"
            loading="lazy" style={{ display: 'block', width: '100%', height: 'auto' }}
          />
        </figure>

        <div style={{ marginTop: 64, paddingTop: 28, borderTop: '1px solid rgba(26,26,26,0.15)' }}>
          <div style={{ fontSize: 14, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--texto-muted)', marginBottom: 18 }}>
            Un proyecto de
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 36, flexWrap: 'wrap' }}>
            <img src="/feria-infinita/logo_outro.png" alt="OUTRO" style={{ height: 40, objectFit: 'contain', opacity: 0.9 }} />
            <img src="/feria-infinita/logo_lab.png" alt="Lab Tecnosocial" style={{ height: 52, objectFit: 'contain', opacity: 0.9 }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default Proyecto;
