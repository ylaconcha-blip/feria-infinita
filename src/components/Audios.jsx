import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../supabase';

const LIME = '#C8F535';
const MUTED = 'rgba(238,245,216,0.45)';

const fmtFecha = (f) => (f ? f.split('-').reverse().join('/') : '');
const fmtHora = (h) => (h ? h.slice(0, 5) : '');

export default function Audios() {
  const [registros, setRegistros] = useState(null);
  const [error, setError] = useState(null);
  const raiz = useRef(null);

  useEffect(() => {
    supabase.from('registros')
      .select('id, fecha_registro, hora_registro, oferta_endemica, descripcion, ferias(id, nombre, ciudad, pais), archivos(tipo, url_storage, duracion_segundos)')
      .eq('estado', 'aprobado')
      .then(({ data, error: err }) => {
        if (err) { console.error(err); setError('No se pudieron cargar los audios.'); }
        else setRegistros(data);
      });
  }, []);

  const grupos = useMemo(() => {
    if (!registros) return [];
    const porFeria = {};
    registros.forEach((r) => {
      const audio = (r.archivos || []).find((a) => a.tipo === 'audio');
      if (!audio || !r.ferias) return;
      const foto = (r.archivos || []).find((a) => a.tipo === 'fotografia');
      (porFeria[r.ferias.id] ||= { feria: r.ferias, items: [] }).items.push({ r, audio, foto });
    });
    const lista = Object.values(porFeria);
    lista.forEach((g) => g.items.sort((a, b) =>
      `${a.r.fecha_registro || '9999'} ${a.r.hora_registro || ''}`.localeCompare(`${b.r.fecha_registro || '9999'} ${b.r.hora_registro || ''}`)));
    return lista.sort((a, b) =>
      `${a.feria.pais}|${a.feria.ciudad}|${a.feria.nombre}`.localeCompare(`${b.feria.pais}|${b.feria.ciudad}|${b.feria.nombre}`, 'es'));
  }, [registros]);

  const total = grupos.reduce((n, g) => n + g.items.length, 0);

  const alReproducir = (e) => {
    raiz.current?.querySelectorAll('audio').forEach((a) => { if (a !== e.currentTarget) a.pause(); });
  };

  return (
    <div ref={raiz} style={{ minHeight: '100vh', background: '#0C0F08', paddingTop: '52px', color: '#EEF5D8', fontFamily: 'Space Mono, monospace' }}>
      <div style={{ maxWidth: 760, margin: '0 auto', padding: '48px 24px 80px' }}>
        <div style={{ fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase', color: LIME, marginBottom: 10 }}>Archivo sonoro</div>
        <h1 style={{ fontFamily: 'Bungee, sans-serif', fontWeight: 400, fontSize: 28, margin: '0 0 8px' }}>Todos los audios</h1>
        <div style={{ fontSize: 11, color: MUTED, marginBottom: 40 }}>
          {registros ? `${total} grabaciones en ${grupos.length} ferias` : 'Cargando…'}
        </div>

        {error && <div style={{ color: '#FF5E1A', fontSize: 12 }}>{error}</div>}

        {grupos.map(({ feria, items }) => (
          <section key={feria.id} style={{ marginBottom: 40 }}>
            <div style={{ borderBottom: '1px solid rgba(200,245,53,0.15)', paddingBottom: 8, marginBottom: 14 }}>
              <div style={{ fontFamily: 'Bungee, sans-serif', fontSize: 16, lineHeight: 1.2 }}>{feria.nombre}</div>
              <div style={{ fontSize: 10, color: MUTED, letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: 4 }}>
                {feria.ciudad} · {feria.pais} · {items.length} {items.length === 1 ? 'audio' : 'audios'}
              </div>
            </div>
            {items.map(({ r, audio, foto }, n) => (
              <div key={r.id} style={{ display: 'flex', gap: 12, background: '#161A10', borderRadius: 3, padding: 10, marginBottom: 8 }}>
                {foto && (
                  <img src={foto.url_storage} alt="" loading="lazy"
                    style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 2, flexShrink: 0 }} />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, marginBottom: 6 }}>
                    <span style={{ color: LIME }}>{String(n + 1).padStart(2, '0')}</span>
                    {(r.fecha_registro || r.hora_registro) && (
                      <span style={{ color: MUTED }}> · {fmtFecha(r.fecha_registro)} {fmtHora(r.hora_registro)}</span>
                    )}
                    {(r.oferta_endemica || r.descripcion) && (
                      <span style={{ color: MUTED }}> · {r.oferta_endemica || r.descripcion}</span>
                    )}
                  </div>
                  <audio controls preload="none" src={audio.url_storage} onPlay={alReproducir} style={{ width: '100%', height: 30 }} />
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
