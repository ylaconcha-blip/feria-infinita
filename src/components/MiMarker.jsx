import { useRef, useState } from 'react';
import { CircleMarker, Popup } from 'react-leaflet';

const MUTED = 'rgba(238,245,216,0.45)';
const LIME = '#C8F535';

const etiqueta = {
  fontSize: '8px', letterSpacing: '0.15em', textTransform: 'uppercase', color: 'rgba(238,245,216,0.35)',
};

const flecha = (lado) => ({
  position: 'absolute', top: '50%', [lado]: 8, transform: 'translateY(-50%)',
  width: 28, height: 28, borderRadius: '50%', border: 'none', cursor: 'pointer',
  background: 'rgba(12,15,8,0.72)', color: LIME, fontSize: 18, lineHeight: '28px', padding: 0,
});

const fmtFecha = (f) => (f ? f.split('-').reverse().slice(0, 2).join('/') : '');
const fmtHora = (h) => (h ? h.slice(0, 5) : '');

function ContenidoPopup({ item, registros }) {
  const [idx, setIdx] = useState(0);
  const listaRef = useRef(null);

  // Fotos en el orden de los registros; cada foto recuerda a qué registro pertenece
  const fotos = registros.flatMap((r) =>
    (r.archivos || []).filter((a) => a.tipo === 'fotografia').map((a) => ({ url: a.url_storage, registroId: r.id })));
  const fotosFinal = fotos.length ? fotos : (item.foto_url ? [{ url: item.foto_url, registroId: null }] : []);
  const audios = registros
    .map((r) => ({ r, audio: (r.archivos || []).find((a) => a.tipo === 'audio') }))
    .filter((x) => x.audio);

  const actual = fotosFinal[idx];
  const mover = (d) => setIdx((i) => (i + d + fotosFinal.length) % fotosFinal.length);

  const alReproducir = (e, registroId) => {
    // un solo audio sonando a la vez
    listaRef.current?.querySelectorAll('audio').forEach((a) => { if (a !== e.currentTarget) a.pause(); });
    // la foto salta a la del registro que suena
    const i = fotosFinal.findIndex((f) => f.registroId === registroId);
    if (i >= 0) setIdx(i);
  };

  return (
    <div style={{
      fontFamily: 'Space Mono, monospace', background: '#161A10', color: '#EEF5D8',
      borderRadius: '3px', overflow: 'hidden', margin: '-14px -20px',
    }}>
      {actual && (
        <div style={{ position: 'relative', background: '#0C0F08' }}>
          <img src={actual.url} alt={item.nombre}
            style={{ width: '100%', aspectRatio: '4/3', objectFit: 'cover', display: 'block' }} />
          {fotosFinal.length > 1 && (
            <>
              <button type="button" aria-label="Foto anterior" style={flecha('left')} onClick={() => mover(-1)}>‹</button>
              <button type="button" aria-label="Foto siguiente" style={flecha('right')} onClick={() => mover(1)}>›</button>
              <div style={{
                position: 'absolute', bottom: 8, right: 8, background: 'rgba(12,15,8,0.72)',
                color: LIME, fontSize: 10, padding: '2px 6px', borderRadius: 2,
              }}>
                {idx + 1} / {fotosFinal.length}
              </div>
            </>
          )}
        </div>
      )}

      <div style={{ padding: '12px 14px' }}>
        <div style={{ ...etiqueta, color: LIME, fontSize: 8, letterSpacing: '0.2em', marginBottom: 6 }}>{item.escala}</div>
        <div style={{ fontFamily: 'Bungee, sans-serif', fontSize: 16, lineHeight: 1.1, marginBottom: 4 }}>{item.nombre}</div>
        <div style={{ fontSize: 10, color: MUTED, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 12 }}>
          {item.ciudad} · {item.pais}
        </div>

        <div style={{ ...etiqueta, marginBottom: 6 }}>
          Audios de campo{audios.length ? ` (${audios.length})` : ''}
        </div>
        <div ref={listaRef} style={{ maxHeight: 210, overflowY: 'auto', paddingRight: 4 }}>
          {audios.length === 0 && item.audio_url && (
            <audio controls preload="none" src={item.audio_url} style={{ width: '100%', height: 28 }} />
          )}
          {audios.map(({ r, audio }, n) => {
            const activo = actual && actual.registroId === r.id;
            return (
              <div key={r.id} style={{
                padding: '6px 8px', marginBottom: 6, background: '#1C2114', borderRadius: 2,
                borderLeft: `2px solid ${activo ? LIME : 'rgba(200,245,53,0.15)'}`,
              }}>
                <div style={{ fontSize: 10, color: activo ? LIME : '#EEF5D8', marginBottom: 4 }}>
                  {String(n + 1).padStart(2, '0')} · {fmtFecha(r.fecha_registro)} {fmtHora(r.hora_registro)}
                  {(r.oferta_endemica || r.descripcion) ? <span style={{ color: MUTED }}>{r.fecha_registro || r.hora_registro ? ' · ' : ' '}{r.oferta_endemica || r.descripcion}</span> : null}
                </div>
                <audio controls preload="none" src={audio.url_storage}
                  onPlay={(e) => alReproducir(e, r.id)}
                  style={{ width: '100%', height: 28 }} />
              </div>
            );
          })}
        </div>

        {item.dias_funcionamiento && (
          <div style={{ marginTop: 8, fontSize: 10, color: MUTED }}>
            {Array.isArray(item.dias_funcionamiento) ? item.dias_funcionamiento.join(', ') : item.dias_funcionamiento}
            {item.tipo_instalacion ? ` · ${item.tipo_instalacion}` : ''}
          </div>
        )}
      </div>
    </div>
  );
}

export default function MiMarker({ item, registros = [] }) {
  const coords = Array.isArray(item.coordenadas)
    ? item.coordenadas
    : item.coordenadas.split(', ').map(Number);
  const centro = [parseFloat(coords[0]), parseFloat(coords[1])];

  return (
    <>
      <CircleMarker center={centro} radius={10} fillOpacity={0} color={LIME} weight={1} opacity={0.3} className="pulse-ring" />
      <CircleMarker center={centro} radius={5} fillOpacity={1} fillColor={LIME} color="#0C0F08" weight={1.5} opacity={1}>
        <Popup minWidth={280} maxWidth={320}>
          <ContenidoPopup item={item} registros={registros} />
        </Popup>
      </CircleMarker>
    </>
  );
}
