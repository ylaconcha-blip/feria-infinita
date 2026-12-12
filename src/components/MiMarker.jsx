import { useState } from 'react';
import { CircleMarker, Popup } from 'react-leaflet';
import Reproductor from './Reproductor';
import { parseCoords } from '../lib/coords';

const LIME = 'var(--acento)';
const ROJO = '#D3382B';

const etiqueta = {
  fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--texto-muted)',
};

const flecha = (lado) => ({
  position: 'absolute', top: '50%', [lado]: 8, transform: 'translateY(-50%)',
  width: 34, height: 34, borderRadius: '50%', border: 'none', cursor: 'pointer',
  background: 'rgba(26,26,26,0.72)', color: '#FFF8E1', fontSize: 22, lineHeight: '32px', padding: 0,
});

const fmtFecha = (f) => (f ? f.split('-').reverse().slice(0, 2).join('/') : '');
const fmtHora = (h) => (h ? h.slice(0, 5) : '');

function ContenidoPopup({ item, registros }) {
  const [idx, setIdx] = useState(0);

  // Fotos en el orden de los registros; cada foto recuerda a qué registro pertenece
  const fotos = registros.flatMap((r) =>
    (r.archivos || []).filter((a) => a.tipo === 'fotografia').map((a) => ({ url: a.url_storage, registroId: r.id })));
  const fotosFinal = fotos.length ? fotos : (item.foto_url ? [{ url: item.foto_url, registroId: null }] : []);
  const audios = registros
    .map((r) => ({ r, audio: (r.archivos || []).find((a) => a.tipo === 'audio') }))
    .filter((x) => x.audio);

  const actual = fotosFinal[idx];
  const mover = (d) => setIdx((i) => (i + d + fotosFinal.length) % fotosFinal.length);

  const saltarAFoto = (registroId) => {
    const i = fotosFinal.findIndex((f) => f.registroId === registroId);
    if (i >= 0) setIdx(i);
  };

  return (
    <div style={{
      fontFamily: 'var(--font-ui)', background: 'var(--panel)', color: 'var(--texto)',
      borderRadius: 3, overflow: 'hidden', margin: 0,
    }}>
      {actual && (
        <div style={{ position: 'relative', background: 'var(--panel2)' }}>
          <img src={actual.url} alt={item.nombre}
            style={{ width: '100%', aspectRatio: '16/10', objectFit: 'cover', display: 'block' }} />
          {fotosFinal.length > 1 && (
            <>
              <button type="button" aria-label="Foto anterior" style={flecha('left')} onClick={() => mover(-1)}>‹</button>
              <button type="button" aria-label="Foto siguiente" style={flecha('right')} onClick={() => mover(1)}>›</button>
              <div style={{
                position: 'absolute', bottom: 8, right: 8, background: 'rgba(26,26,26,0.72)',
                color: '#FFF8E1', fontSize: 12, padding: '3px 8px', borderRadius: 2,
              }}>
                {idx + 1} / {fotosFinal.length}
              </div>
            </>
          )}
        </div>
      )}

      <div style={{ padding: '14px 16px' }}>
        <div style={{ ...etiqueta, color: LIME, marginBottom: 6 }}>{item.escala}</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 23, lineHeight: 1.1, marginBottom: 6, textShadow: '1.5px 1.5px 0 rgba(26,26,26,0.18)' }}>{item.nombre}</div>
        <div style={{ ...etiqueta, marginBottom: 14 }}>{item.ciudad} · {item.pais}</div>

        <div style={{ ...etiqueta, marginBottom: 8 }}>
          Audios de campo{audios.length ? ` (${audios.length})` : ''}
        </div>
        <div style={{ maxHeight: 'min(230px, 26vh)', overflowY: 'auto', paddingRight: 4 }}>
          {audios.length === 0 && item.audio_url && <Reproductor src={item.audio_url} />}
          {audios.map(({ r, audio }, n) => {
            const activo = actual && actual.registroId === r.id;
            const nota = r.oferta_endemica || r.descripcion;
            return (
              <div key={r.id} style={{
                padding: '8px 10px', marginBottom: 8, background: 'var(--panel2)', borderRadius: 2,
                borderLeft: `3px solid ${activo ? LIME : 'rgba(26,26,26,0.15)'}`,
              }}>
                <div style={{ fontSize: 13, marginBottom: 6, lineHeight: 1.35 }}>
                  <span style={{ color: LIME, fontWeight: 700 }}>{String(n + 1).padStart(2, '0')}</span>
                  {(r.fecha_registro || r.hora_registro) && (
                    <span style={{ color: 'var(--texto-muted)' }}> · {fmtFecha(r.fecha_registro)} {fmtHora(r.hora_registro)}</span>
                  )}
                  {nota && <span style={{ color: 'var(--texto-muted)' }}> · {nota}</span>}
                </div>
                <Reproductor src={audio.url_storage} duracion={audio.duracion_segundos} onPlay={() => saltarAFoto(r.id)} />
              </div>
            );
          })}
        </div>

        {item.dias_funcionamiento && (
          <div style={{ marginTop: 10, fontSize: 13, color: 'var(--texto-muted)' }}>
            {Array.isArray(item.dias_funcionamiento) ? item.dias_funcionamiento.join(', ') : item.dias_funcionamiento}
            {item.tipo_instalacion ? ` · ${item.tipo_instalacion}` : ''}
          </div>
        )}
      </div>
    </div>
  );
}

export default function MiMarker({ item, registros = [] }) {
  const centro = parseCoords(item.coordenadas);
  if (!centro) return null;

  return (
    <>
      <CircleMarker center={centro} radius={17} fillOpacity={0.2} fillColor={ROJO} color={ROJO} weight={1} opacity={0.5} interactive={false} />
      <CircleMarker center={centro} radius={8} fillOpacity={1} fillColor={ROJO} color="#1A1A1A" weight={2.5} opacity={1}>
        <Popup
          minWidth={300} maxWidth={340}
          maxHeight={Math.max(320, window.innerHeight - 170)}
          autoPanPaddingTopLeft={[24, 76]} autoPanPaddingBottomRight={[24, 28]}
        >
          <ContenidoPopup item={item} registros={registros} />
        </Popup>
      </CircleMarker>
    </>
  );
}
