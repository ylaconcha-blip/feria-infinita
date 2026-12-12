import { MapContainer, TileLayer, ZoomControl, useMap } from 'react-leaflet';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabase';
import MiMarker from './MiMarker';
import CitySelector from './CitySelector';
import FormularioFeria from './FormularioFeria';
import { parseCoords } from '../lib/coords';
import './Mapa.css';
import L from 'leaflet';
import '../lib/zoomSuave';

// Abarca desde México hasta la Patagonia (CDMX está en lng -99)
const limites = L.latLngBounds(L.latLng(-60.0, -125.0), L.latLng(35.0, -24.0));

// La key de MapTiler va en el código público: restringirla por origen en el panel de MapTiler
const MAPTILER_KEY = 'lmlk6XPIfLVg4GXasvel';
const ESTILOS = [
  { id: 'backdrop-light', nombre: 'Claro' },   // el primero es el que se ve al entrar
  { id: 'backdrop-dark', nombre: 'Oscuro' },
  { id: 'streets-v2', nombre: 'Calles' },
];
const ESTILO_RESPALDO = 'darkmatter';

function estiloGuardado() {
  try {
    const g = localStorage.getItem('feria-estilo');
    return ESTILOS.some((e) => e.id === g) ? g : ESTILOS[0].id;
  } catch { return ESTILOS[0].id; }
}

// Si un estilo no responde (id inexistente en el plan), vuelve al que ya funcionaba
function CapaBase({ estilo, onFallo }) {
  const errores = useRef(0);
  useEffect(() => { errores.current = 0; }, [estilo]);
  return (
    <TileLayer
      key={estilo}
      url={`https://api.maptiler.com/maps/${estilo}/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`}
      attribution="© MapTiler © OpenStreetMap contributors"
      keepBuffer={6}
      updateWhenZooming={false}
      updateWhenIdle={false}
      updateInterval={120}
      eventHandlers={{ tileerror: () => { errores.current += 1; if (errores.current === 4) onFallo(); } }}
    />
  );
}

// Al cargar las ferias, encuadra el mapa para que se vean todas (una sola vez)
function AjusteInicial({ ferias }) {
  const map = useMap();
  const hecho = useRef(false);
  useEffect(() => {
    if (hecho.current || !ferias.length) return;
    const puntos = ferias.map((f) => parseCoords(f.coordenadas)).filter(Boolean);
    if (!puntos.length) return;
    hecho.current = true;
    map.fitBounds(L.latLngBounds(puntos), { padding: [70, 70], maxZoom: 6, animate: false });
  }, [ferias, map]);
  return null;
}

export default function Mapa() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [data, setData] = useState([]);
  const [registrosPorFeria, setRegistrosPorFeria] = useState({});
  const [estilo, setEstilo] = useState(estiloGuardado);
  const [aviso, setAviso] = useState(null);

  useEffect(() => {
    supabase.from('mapa_ferias').select('*')
      .then(({ data: ferias, error }) => {
        if (error) console.error(error);
        else setData(ferias);
      });

    supabase.from('registros')
      .select('id, feria_id, fecha_registro, hora_registro, oferta_endemica, descripcion, archivos(tipo, url_storage, duracion_segundos)')
      .eq('estado', 'aprobado')
      .order('fecha_registro', { ascending: true })
      .order('hora_registro', { ascending: true })
      .then(({ data: regs, error }) => {
        if (error) { console.error(error); return; }
        const porFeria = {};
        regs.forEach((r) => { (porFeria[r.feria_id] ||= []).push(r); });
        setRegistrosPorFeria(porFeria);
      });
  }, []);

  const elegirEstilo = (id) => {
    setEstilo(id);
    setAviso(null);
    try { localStorage.setItem('feria-estilo', id); } catch { /* sin almacenamiento: no pasa nada */ }
  };

  const alFallar = () => {
    if (estilo === ESTILO_RESPALDO) return;
    setEstilo(ESTILO_RESPALDO);
    setAviso('Ese estilo de mapa no está disponible. Volví al oscuro clásico.');
    setTimeout(() => setAviso(null), 7000);
  };

  return (
    <div style={{ position: 'relative', height: '100%', width: '100%' }}>
      <FormularioFeria onToggle={setIsFormOpen} />

      <div style={{
        position: 'absolute', left: 84, bottom: 20, zIndex: 999, display: 'flex',
        background: 'var(--panel)', border: '1px solid var(--borde-hover)', borderRadius: 3, overflow: 'hidden',
      }}>
        {ESTILOS.map((e) => (
          <button
            key={e.id} type="button" onClick={() => elegirEstilo(e.id)}
            aria-pressed={estilo === e.id}
            style={{
              fontFamily: 'var(--font-ui)', fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase',
              padding: '9px 12px', border: 'none', cursor: 'pointer',
              background: estilo === e.id ? 'var(--acento)' : 'transparent',
              color: estilo === e.id ? 'var(--crema)' : 'var(--texto)',
            }}
          >
            {e.nombre}
          </button>
        ))}
      </div>

      {aviso && (
        <div style={{
          position: 'absolute', left: '50%', bottom: 76, transform: 'translateX(-50%)', zIndex: 999,
          background: 'var(--panel)', border: '1px solid var(--naranja)', color: 'var(--texto)',
          fontFamily: 'var(--font-ui)', fontSize: 13, padding: '8px 14px', borderRadius: 3,
        }}>
          {aviso}
        </div>
      )}

      <MapContainer
        center={[-8.700, -72.082]}
        zoom={5} minZoom={3} maxZoom={17}
        maxBounds={limites}
        maxBoundsViscosity={0.6}
        scrollWheelZoom={false}
        zoomSuave
        zoomSnap={0.25}
        zoomDelta={0.5}
        inertia
        inertiaDeceleration={2400}
        easeLinearity={0.25}
        bounceAtZoomLimits={false}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
      >
        <CapaBase estilo={estilo} onFallo={alFallar} />
        <AjusteInicial ferias={data} />
        <CitySelector isFormOpen={isFormOpen} ferias={data} />
        {data.map((item) => (
          <MiMarker key={item.id} item={item} registros={registrosPorFeria[item.id] || []} />
        ))}
        <ZoomControl position="bottomright" />
      </MapContainer>
    </div>
  );
}
