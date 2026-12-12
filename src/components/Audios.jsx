import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../supabase';
import Reproductor from './Reproductor';

const LIME = 'var(--acento)';

const fmtFecha = (f) => (f ? f.split('-').reverse().join('/') : '');
const fmtHora = (h) => (h ? h.slice(0, 5) : '');

export default function Audios() {
  const [registros, setRegistros] = useState(null);
  const [error, setError] = useState(null);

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

  return (
    <div style={{ minHeight: '100vh', background: 'var(--fondo)', paddingTop: 52, color: 'var(--texto)', fontFamily: 'var(--font-ui)' }}>
      <div style={{ maxWidth: 780, margin: '0 auto', padding: '48px 20px 80px' }}>
        <div style={{ fontSize: 12, letterSpacing: '0.18em', textTransform: 'uppercase', color: LIME, marginBottom: 10 }}>Archivo sonoro</div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 'clamp(30px, 6vw, 44px)', lineHeight: 1, margin: '0 0 10px' }}>
          Todos los audios
        </h1>
        <div style={{ fontSize: 14, color: 'var(--texto-muted)', marginBottom: 44 }}>
          {registros ? `${total} grabaciones en ${grupos.length} ferias` : 'Cargando…'}
        </div>

        {error && <div style={{ color: 'var(--naranja)', fontSize: 14 }}>{error}</div>}

        {grupos.map(({ feria, items }) => (
          <section key={feria.id} style={{ marginBottom: 44 }}>
            <div style={{ borderBottom: '1px solid var(--borde)', paddingBottom: 10, marginBottom: 14 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, lineHeight: 1.15 }}>{feria.nombre}</div>
              <div style={{ fontSize: 12, color: 'var(--texto-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: 6 }}>
                {feria.ciudad} · {feria.pais} · {items.length} {items.length === 1 ? 'audio' : 'audios'}
              </div>
            </div>
            {items.map(({ r, audio, foto }, n) => (
              <div key={r.id} style={{ display: 'flex', gap: 14, background: 'var(--panel)', borderRadius: 3, padding: 12, marginBottom: 10 }}>
                {foto && (
                  <img src={foto.url_storage} alt="" loading="lazy"
                    style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 2, flexShrink: 0 }} />
                )}
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 8 }}>
                  <div style={{ fontSize: 14, lineHeight: 1.35 }}>
                    <span style={{ color: LIME, fontWeight: 700 }}>{String(n + 1).padStart(2, '0')}</span>
                    {(r.fecha_registro || r.hora_registro) && (
                      <span style={{ color: 'var(--texto-muted)' }}> · {fmtFecha(r.fecha_registro)} {fmtHora(r.hora_registro)}</span>
                    )}
                    {(r.oferta_endemica || r.descripcion) && (
                      <span style={{ color: 'var(--texto-muted)' }}> · {r.oferta_endemica || r.descripcion}</span>
                    )}
                  </div>
                  <Reproductor src={audio.url_storage} duracion={audio.duracion_segundos} />
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
