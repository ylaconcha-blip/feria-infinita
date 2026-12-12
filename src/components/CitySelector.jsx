import { useState, useEffect, useMemo } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';

// Las ciudades salen de las ferias cargadas: al aprobar una feria en una ciudad nueva, aparece sola.
function agruparCiudades(ferias) {
  const porCiudad = {};
  ferias.forEach((f) => {
    const c = Array.isArray(f.coordenadas) ? f.coordenadas : String(f.coordenadas).split(',').map(Number);
    const lat = parseFloat(c[0]); const lng = parseFloat(c[1]);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;
    const k = `${f.pais}|${f.ciudad}`;
    (porCiudad[k] ||= { ciudad: f.ciudad, pais: f.pais, puntos: [] }).puntos.push([lat, lng]);
  });
  const porPais = {};
  Object.values(porCiudad).forEach((c) => { (porPais[c.pais] ||= []).push(c); });
  return Object.keys(porPais).sort().map((pais) => ({
    pais, ciudades: porPais[pais].sort((a, b) => a.ciudad.localeCompare(b.ciudad, 'es')),
  }));
}

export default function CitySelector({ isFormOpen = false, ferias = [] }) {
  const [selectedCity, setSelectedCity] = useState('Todas');
  const [isMobile, setIsMobile] = useState(false);
  const map = useMap();
  const grupos = useMemo(() => agruparCiudades(ferias), [ferias]);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const handleCityChange = (e) => {
    const valor = e.target.value;
    setSelectedCity(valor);
    if (!map) return;
    let puntos;
    if (valor === 'Todas') {
      puntos = grupos.flatMap((g) => g.ciudades.flatMap((c) => c.puntos));
    } else {
      const [pais, ciudad] = valor.split('|');
      puntos = grupos.find((g) => g.pais === pais)?.ciudades.find((c) => c.ciudad === ciudad)?.puntos || [];
    }
    if (!puntos.length) return;
    map.flyToBounds(L.latLngBounds(puntos), {
      padding: [70, 70], maxZoom: valor === 'Todas' ? 5 : 13,
      duration: 1.5, easeLinearity: 0.15, noMoveStart: true,
    });
  };

  if (isMobile && isFormOpen) return null;

  return (
    <div style={{
      position: 'absolute', top: 20, right: 20, zIndex: 999,
      background: 'var(--panel)', border: '1px solid var(--borde-hover)',
      borderRadius: '3px', padding: '12px 14px', minWidth: '180px',
    }}>
      <div style={{
        fontSize: '9px', letterSpacing: '0.2em', textTransform: 'uppercase',
        color: 'var(--acento)', marginBottom: '10px',
      }}>
        Seleccionar ciudad
      </div>
      <select
        value={selectedCity}
        onChange={handleCityChange}
        style={{
          width: '100%', background: 'var(--panel2)', border: '1px solid var(--borde-hover)',
          color: 'var(--texto)', fontFamily: 'Space Mono, monospace', fontSize: '11px',
          padding: '7px 10px', borderRadius: '2px', cursor: 'pointer', outline: 'none',
          appearance: 'none',
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='7'%3E%3Cpath d='M0 0l5 7 5-7z' fill='%23C8F535'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center', paddingRight: '28px',
        }}
      >
        <option value="Todas" style={{ background: '#1C2114' }}>Todas las ciudades</option>
        {grupos.map((g) => (
          <optgroup key={g.pais} label={g.pais} style={{ background: '#1C2114' }}>
            {g.ciudades.map((c) => (
              <option key={`${g.pais}|${c.ciudad}`} value={`${g.pais}|${c.ciudad}`} style={{ background: '#1C2114' }}>
                {c.ciudad}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
