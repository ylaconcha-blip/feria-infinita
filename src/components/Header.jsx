import { NavLink, useLocation, useNavigate } from 'react-router';

const enlace = (isActive) => ({
  textDecoration: 'none', fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase',
  color: isActive ? 'var(--crema)' : 'rgba(255,248,225,0.78)',
  padding: '17px 10px 15px', borderBottom: `3px solid ${isActive ? 'var(--amarillo)' : 'transparent'}`,
});

function Header() {
  const location = useLocation();
  const navigate = useNavigate();

  // El formulario vive en la página del mapa: se abre por evento
  const abrirFormulario = () => {
    const enMapa = location.pathname === '/';
    if (!enMapa) navigate('/');
    setTimeout(() => window.dispatchEvent(new Event('abrir-formulario')), enMapa ? 0 : 400);
  };

  return (
    <header style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1100, height: 52,
      background: 'var(--verde)', borderBottom: '2px solid var(--tinta)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px',
      fontFamily: 'var(--font-ui)',
    }}>
      <style>{`
        @media (max-width: 640px) {
          .nav-mapa { display: none !important; }
          .nav-logo { font-size: 14px !important; }
          .nav-contrib-txt { display: none !important; }
          .nav-contrib-plus { display: inline !important; }
        }
      `}</style>

      <NavLink to="/" style={{ textDecoration: 'none' }}>
        <div className="nav-logo" style={{ fontFamily: 'var(--font-display)', fontSize: 18, letterSpacing: '0.03em', color: 'var(--crema)', whiteSpace: 'nowrap', textShadow: '2px 2px 0 var(--tinta)' }}>
          LA <span style={{ color: 'var(--amarillo)' }}>FERIA</span> INFINITA
        </div>
      </NavLink>

      <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <NavLink to="/" end className="nav-mapa" style={({ isActive }) => enlace(isActive)}>Mapa</NavLink>
        <NavLink to="/audios" style={({ isActive }) => enlace(isActive)}>Audios</NavLink>
        <NavLink to="/proyecto" style={({ isActive }) => enlace(isActive)}>El proyecto</NavLink>
        <button
          type="button" onClick={abrirFormulario} aria-label="Contribuir con una feria"
          style={{
            marginLeft: 10, fontFamily: 'inherit', fontSize: 12, letterSpacing: '0.12em', textTransform: 'uppercase',
            color: 'var(--tinta)', background: 'var(--amarillo)', border: '2px solid var(--tinta)', boxShadow: '2px 2px 0 var(--tinta)', borderRadius: 2,
            padding: '8px 14px', cursor: 'pointer', fontWeight: 700,
          }}
        >
          <span className="nav-contrib-txt">+ Contribuir</span>
          <span className="nav-contrib-plus" style={{ display: 'none', fontSize: 16, lineHeight: 1 }}>+</span>
        </button>
      </nav>
    </header>
  );
}

export default Header;
