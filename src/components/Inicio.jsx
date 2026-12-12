import { useState } from 'react';
import Intro from './Intro';
import Mapa from './Mapa';
import Proyecto from './Proyecto';
import Audios from './Audios';
import { Routes, Route, useLocation } from 'react-router';
import Header from './Header';

export default function Inicio() {
  const location = useLocation();
  const isMapRoute = location.pathname === '/' || location.pathname === '/feria-infinita/';
  const [showIntro, setShowIntro] = useState(true);

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>

      {showIntro && <Intro onDismiss={() => setShowIntro(false)} />}

      <Header />

      <main style={isMapRoute
        ? { flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden', paddingTop: '52px', boxSizing: 'border-box' }
        : { flex: 1, position: 'relative', overflow: 'auto' }}>
        <Routes>
          <Route path="/" element={<Mapa />} />
          <Route path="/audios" element={<Audios />} />
          <Route path="/proyecto" element={<Proyecto />} />
        </Routes>
      </main>

    </div>
  );
}