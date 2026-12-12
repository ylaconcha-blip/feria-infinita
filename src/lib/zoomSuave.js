// Zoom continuo para Leaflet: la rueda, la pinza del trackpad (ctrl + rueda) y el gesto de Safari
// mueven una "meta" de zoom y el mapa la persigue cuadro a cuadro, manteniendo fijo el punto bajo el cursor.
// Reemplaza al zoom por saltos de nivel entero. Se activa con la opción zoomSuave (true por defecto).
import L from 'leaflet';

L.Map.mergeOptions({
  zoomSuave: true,
  zoomSuaveSensibilidad: 1, // 1 = normal; más alto = más rápido
});

const PX_RUEDA = 0.005;   // niveles de zoom por píxel de rueda o de scroll de dos dedos
const PX_PINZA = 0.014;   // la pinza del trackpad llega como rueda con ctrlKey y deltas chicos
const SEGUIMIENTO = 0.22; // fracción de la distancia a la meta que se recorre en cada cuadro

const ZoomSuave = L.Handler.extend({
  addHooks() {
    const c = this._map.getContainer();
    L.DomEvent.on(c, 'wheel', this._alRueda, this);
    // Safari manda la pinza del trackpad como eventos "gesture", no como rueda
    c.addEventListener('gesturestart', this._gInicio = this._alGestoInicio.bind(this), { passive: false });
    c.addEventListener('gesturechange', this._gCambio = this._alGestoCambio.bind(this), { passive: false });
    c.addEventListener('gestureend', this._gFin = () => this._programarFin(60), { passive: true });
  },

  removeHooks() {
    const c = this._map.getContainer();
    L.DomEvent.off(c, 'wheel', this._alRueda, this);
    c.removeEventListener('gesturestart', this._gInicio);
    c.removeEventListener('gesturechange', this._gCambio);
    c.removeEventListener('gestureend', this._gFin);
    this._terminar();
  },

  _limitar(z) {
    const m = this._map;
    return Math.min(m.getMaxZoom(), Math.max(m.getMinZoom(), z));
  },

  _comenzar(e) {
    const map = this._map;
    this._activo = true;
    this._movido = false;
    map._stop();
    if (map._panAnim) map._panAnim.stop();
    this._punto = map.mouseEventToContainerPoint(e);
    this._ancla = map.containerPointToLatLng(this._punto);
    this._meta = map.getZoom();
    this._raf = requestAnimationFrame(this._cuadro.bind(this));
  },

  _alRueda(e) {
    L.DomEvent.preventDefault(e);
    L.DomEvent.stopPropagation(e);
    let d = e.deltaY;
    if (e.deltaMode === 1) d *= 16;       // líneas -> px
    else if (e.deltaMode === 2) d *= 100; // páginas -> px
    const k = (e.ctrlKey ? PX_PINZA : PX_RUEDA) * (this._map.options.zoomSuaveSensibilidad || 1);
    if (!this._activo) this._comenzar(e);
    this._meta = this._limitar(this._meta - d * k);
    this._punto = this._map.mouseEventToContainerPoint(e);
    this._programarFin(160);
  },

  _alGestoInicio(e) {
    e.preventDefault();
    this._zoomBase = this._map.getZoom();
    if (!this._activo) this._comenzar(e);
  },

  _alGestoCambio(e) {
    e.preventDefault();
    if (!this._activo) this._comenzar(e);
    this._meta = this._limitar(this._zoomBase + Math.log2(e.scale));
    this._punto = this._map.mouseEventToContainerPoint(e);
    this._programarFin(250);
  },

  _programarFin(ms) {
    clearTimeout(this._t);
    this._t = setTimeout(() => this._terminar(), ms);
  },

  _cuadro() {
    if (!this._activo) return;
    const map = this._map;
    const z = map.getZoom();
    let nz = z + (this._meta - z) * SEGUIMIENTO;
    if (Math.abs(this._meta - nz) < 0.002) nz = this._meta;

    if (nz !== z) {
      const centroVista = map.getSize().divideBy(2);
      const desfase = this._punto.subtract(centroVista);
      const centro = map.unproject(map.project(this._ancla, nz).subtract(desfase), nz);
      if (!this._movido) { map._moveStart(true, false); this._movido = true; }
      map._move(centro, nz);
    }
    this._raf = requestAnimationFrame(this._cuadro.bind(this));
  },

  _terminar() {
    if (!this._activo) return;
    clearTimeout(this._t);
    cancelAnimationFrame(this._raf);
    this._activo = false;
    if (this._movido) this._map._moveEnd(true);
    this._movido = false;
  },
});

L.Map.addInitHook('addHandler', 'zoomSuave', ZoomSuave);
export default ZoomSuave;
