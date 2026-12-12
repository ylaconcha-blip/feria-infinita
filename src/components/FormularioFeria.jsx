import { useState, useEffect } from 'react';
import { supabase } from '../supabase';

const PAISES = ['Bolivia','Chile','Perú','Argentina','Colombia','Ecuador','México','Brasil','Uruguay','Paraguay','Venezuela'];
const MAX_AUDIO = 50 * 1024 * 1024;
const MAX_FOTO = 10 * 1024 * 1024;

const campo = {
  width: '100%', boxSizing: 'border-box', padding: '10px 12px',
  background: 'var(--panel2)', color: 'var(--texto)',
  border: '1px solid var(--borde)', borderRadius: 2,
  fontFamily: 'var(--font-ui)', fontSize: 15,
};
const etiqueta = {
  display: 'block', marginBottom: 6, fontFamily: 'var(--font-ui)',
  fontSize: 12, letterSpacing: '0.15em', textTransform: 'uppercase',
  color: 'var(--texto-muted)',
};

export default function FormularioFeria({ onToggle }) {
  const [isOpen, setIsOpen] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [fotoFile, setFotoFile] = useState(null);
  const [autorizo, setAutorizo] = useState(false);
  const [f, setF] = useState({
    nombre: '', ciudad: '', pais: 'Bolivia', descripcion: '',
    lat: '', lng: '', contribuyente: '', email: '',
  });

  useEffect(() => {
    const abrir = () => { setIsOpen(true); if (onToggle) onToggle(true); };
    window.addEventListener('abrir-formulario', abrir);
    return () => window.removeEventListener('abrir-formulario', abrir);
  }, [onToggle]);

  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const toggle = () => {
    const n = !isOpen;
    setIsOpen(n);
    if (onToggle) onToggle(n);
  };

  const usarUbicacion = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (p) => setF((s) => ({ ...s, lat: p.coords.latitude.toFixed(6), lng: p.coords.longitude.toFixed(6) })),
      () => setMensaje({ ok: false, t: 'No se pudo obtener la ubicación.' })
    );
  };

  const subir = async (bucket, file, feriaId) => {
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase();
    const path = `${feriaId}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file);
    if (error) throw error;
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return { path, url: data.publicUrl, ext };
  };

  const enviar = async () => {
    setMensaje(null);
    const lat = parseFloat(f.lat);
    const lng = parseFloat(f.lng);
    if (!f.nombre.trim() || !f.ciudad.trim()) return setMensaje({ ok: false, t: 'Nombre y ciudad son obligatorios.' });
    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180 || (lat === 0 && lng === 0))
      return setMensaje({ ok: false, t: 'Indica latitud y longitud válidas.' });
    if (!autorizo) return setMensaje({ ok: false, t: 'Debes aceptar la licencia para enviar.' });
    if (audioFile && audioFile.size > MAX_AUDIO) return setMensaje({ ok: false, t: 'El audio supera 50 MB.' });
    if (fotoFile && fotoFile.size > MAX_FOTO) return setMensaje({ ok: false, t: 'La foto supera 10 MB.' });

    setEnviando(true);
    try {
      const { data, error } = await supabase.rpc('enviar_feria', {
        p_nombre: f.nombre, p_ciudad: f.ciudad, p_pais: f.pais,
        p_lat: lat, p_lng: lng, p_descripcion: f.descripcion,
        p_autorizo_cc: autorizo,
        p_contribuyente: f.contribuyente || null,
        p_email: f.email || null,
      });
      if (error) throw error;

      const adjuntos = [['audios', audioFile, 'audio'], ['fotos', fotoFile, 'fotografia']];
      for (const [bucket, file, tipo] of adjuntos) {
        if (!file) continue;
        const up = await subir(bucket, file, data.feria_id);
        const { error: e2 } = await supabase.rpc('adjuntar_archivo', {
          p_registro_id: data.registro_id, p_tipo: tipo, p_url: up.url, p_bucket: bucket,
          p_path: up.path, p_nombre: file.name, p_bytes: file.size, p_formato: up.ext,
        });
        if (e2) throw e2;
      }

      setMensaje({ ok: true, t: 'Feria enviada. Quedará visible después de moderación.' });
      setF({ nombre: '', ciudad: '', pais: 'Bolivia', descripcion: '', lat: '', lng: '', contribuyente: '', email: '' });
      setAudioFile(null); setFotoFile(null); setAutorizo(false);
    } catch (err) {
      console.error(err);
      setMensaje({ ok: false, t: 'No se pudo enviar: ' + (err.message || 'error desconocido') });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <button
        onClick={toggle}
        aria-label={isOpen ? 'Cerrar formulario' : 'Agregar feria'}
        style={{
          position: 'fixed', zIndex: 1001, left: isOpen ? 420 : 20, bottom: 20,
          width: 52, height: 52, borderRadius: '50%', border: 'none', cursor: 'pointer',
          background: 'var(--acento)', color: 'var(--crema)', fontSize: 26, fontWeight: 700,
          transition: 'left .25s ease',
        }}
      >
        {isOpen ? '×' : '+'}
      </button>

      {isOpen && (
        <aside style={{
          position: 'fixed', left: 0, top: 0, height: '100vh', width: 400, maxWidth: '100%',
          zIndex: 1000, overflowY: 'auto', boxSizing: 'border-box', padding: '72px 24px 32px',
          background: 'var(--panel)', borderRight: '1px solid var(--borde-hover)',
          color: 'var(--texto)', fontFamily: 'var(--font-ui)',
        }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20, margin: '0 0 24px', color: 'var(--acento)', fontWeight: 400 }}>
            Suma una feria
          </h2>

          <label style={etiqueta}>Nombre de la feria *</label>
          <input style={campo} value={f.nombre} onChange={set('nombre')} maxLength={120} />

          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <div style={{ flex: 1 }}>
              <label style={etiqueta}>Ciudad *</label>
              <input style={campo} value={f.ciudad} onChange={set('ciudad')} maxLength={120} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={etiqueta}>País</label>
              <select style={campo} value={f.pais} onChange={set('pais')}>
                {PAISES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <div style={{ flex: 1 }}>
              <label style={etiqueta}>Latitud *</label>
              <input style={campo} placeholder="-16.498" value={f.lat} onChange={set('lat')} inputMode="decimal" />
            </div>
            <div style={{ flex: 1 }}>
              <label style={etiqueta}>Longitud *</label>
              <input style={campo} placeholder="-68.164" value={f.lng} onChange={set('lng')} inputMode="decimal" />
            </div>
          </div>
          <button type="button" onClick={usarUbicacion} style={{
            marginTop: 8, background: 'none', border: '1px solid var(--borde-hover)', color: 'var(--acento)',
            padding: '6px 10px', fontFamily: 'inherit', fontSize: 13, cursor: 'pointer', borderRadius: 2,
          }}>
            Usar mi ubicación actual
          </button>

          <label style={{ ...etiqueta, marginTop: 16 }}>Descripción</label>
          <textarea style={{ ...campo, resize: 'vertical' }} rows={3} value={f.descripcion} onChange={set('descripcion')} maxLength={2000} />

          <label style={{ ...etiqueta, marginTop: 16 }}>Audio (WAV, MP3, máx. 50 MB)</label>
          <input type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files[0] || null)}
            style={{ ...campo, padding: 8 }} />

          <label style={{ ...etiqueta, marginTop: 16 }}>Fotografía (JPG, PNG, máx. 10 MB)</label>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFotoFile(e.target.files[0] || null)}
            style={{ ...campo, padding: 8 }} />

          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <div style={{ flex: 1 }}>
              <label style={etiqueta}>Tu nombre (opcional)</label>
              <input style={campo} value={f.contribuyente} onChange={set('contribuyente')} maxLength={120} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={etiqueta}>Email (opcional)</label>
              <input style={campo} type="email" value={f.email} onChange={set('email')} maxLength={160} />
            </div>
          </div>

          <label style={{ display: 'flex', gap: 10, marginTop: 20, fontSize: 14, lineHeight: 1.5, cursor: 'pointer' }}>
            <input type="checkbox" checked={autorizo} onChange={(e) => setAutorizo(e.target.checked)} style={{ marginTop: 3 }} />
            <span>Autorizo la publicación de este material bajo licencia Creative Commons.</span>
          </label>

          {mensaje && (
            <p style={{ marginTop: 16, fontSize: 14, color: mensaje.ok ? 'var(--acento)' : 'var(--naranja)' }}>{mensaje.t}</p>
          )}

          <button onClick={enviar} disabled={enviando} style={{
            width: '100%', marginTop: 20, padding: '14px 0', border: 'none', borderRadius: 2,
            background: 'var(--acento)', color: 'var(--crema)', fontFamily: 'var(--font-ui)',
            fontWeight: 700, fontSize: 13, letterSpacing: '0.15em', cursor: enviando ? 'wait' : 'pointer',
            opacity: enviando ? 0.6 : 1,
          }}>
            {enviando ? 'ENVIANDO…' : 'AGREGAR AL MAPA →'}
          </button>
        </aside>
      )}
    </>
  );
}
