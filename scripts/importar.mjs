// Importa importar/plan.json a Supabase (ferias existentes + registros + audios + fotos).
// Por defecto es SIMULACIÓN (no escribe nada). Para escribir:
//   SUPABASE_SERVICE_ROLE_KEY="..." node scripts/importar.mjs --ejecutar [--reemplazar] [--licencia "CC BY-NC-SA"]
// La service_role key NO va en .env.local ni en el repo: solo en la variable de entorno de esa ejecución.
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const args = process.argv.slice(2);
const EJECUTAR = args.includes('--ejecutar');
const REEMPLAZAR = args.includes('--reemplazar');
const li = args.indexOf('--licencia');
const LICENCIA = li >= 0 ? args[li + 1] : null;
if (LICENCIA && !['CC BY', 'CC BY-SA', 'CC BY-NC', 'CC BY-NC-SA', 'CC0', 'propia'].includes(LICENCIA))
  throw new Error('Licencia inválida: ' + LICENCIA);

const pi = args.indexOf('--plan');
const plan = JSON.parse(fs.readFileSync(pi >= 0 ? args[pi + 1] : 'importar/plan.json', 'utf8'));
if (REEMPLAZAR && plan.agregar_solamente) throw new Error('Este plan es solo de agregado: no uses --reemplazar');
const EXISTENTES = ['Feria 16 de Julio', 'La Cancha', 'Linderos', 'Cap. Ávalos', 'Feria Tripartita'];
const NUEVAS = [...new Set(plan.registros.map(r => r.feria))].filter(f => !EXISTENTES.includes(f));

console.log(`Registros: ${plan.registros.length} | fotos: ${plan.registros.reduce((n, r) => n + r.fotos.length, 0)}`);
console.log(`Ferias nuevas a crear: ${NUEVAS.join(', ') || 'ninguna'}`);
if (plan.centro_el_alto) console.log(`El Alto pasará a lat/lng ${plan.centro_el_alto.join(', ')}`);
console.log(`Licencia: ${LICENCIA ?? '(sin definir, queda NULL)'} | reemplazar registros existentes: ${REEMPLAZAR}`);
if (!EXISTENTES.length || !EJECUTAR) {
  console.log('\nSIMULACIÓN: no se escribió nada. Agrega --ejecutar para importar.');
  process.exit(0);
}

const env = Object.fromEntries(fs.readFileSync('.env.local', 'utf8').split('\n')
  .filter(l => l.includes('=')).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!key) throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY en el entorno');
const sb = createClient(env.VITE_SUPABASE_URL, key, { auth: { persistSession: false } });
const ok = (r, ctx) => { if (r.error) throw new Error(`${ctx}: ${r.error.message}`); return r.data; };

// 1) ferias
const ids = {};
for (const nombre of [...EXISTENTES, ...NUEVAS]) {
  let f = ok(await sb.from('ferias').select('id').eq('nombre', nombre).maybeSingle(), 'buscar ' + nombre);
  if (!f) {
    const r0 = plan.registros.find(r => r.feria === nombre);
    f = ok(await sb.from('ferias').insert({
      nombre, escala: r0.escala, tipo_instalacion: r0.tipo_instalacion ?? null, dias_funcionamiento: r0.dias ?? null,
      ciudad: r0.ciudad, pais: r0.pais, lat: r0.lat, lng: r0.lng, estado: 'aprobado', verificada: true,
    }).select('id').single(), 'crear ' + nombre);
    console.log('feria creada:', nombre);
  }
  ids[nombre] = f.id;
}

// 2) reemplazo de registros previos (DESTRUCTIVO: borra registros y archivos de esas ferias)
if (REEMPLAZAR) {
  const del = ok(await sb.from('registros').delete().in('feria_id', EXISTENTES.map(n => ids[n])).select('id'), 'borrar registros');
  console.log('registros previos borrados:', del.length);
}

// 3) El Alto: una sola coordenada
if (plan.centro_el_alto) ok(await sb.from('ferias').update({ lat: plan.centro_el_alto[0], lng: plan.centro_el_alto[1] })
  .eq('id', ids['Feria 16 de Julio']).select('id'), 'coordenada El Alto');

// 4) registros + archivos
const subir = async (bucket, path, local, mime) => {
  const r = await sb.storage.from(bucket).upload(path, fs.readFileSync(local), { contentType: mime, upsert: true });
  if (r.error) throw new Error(`storage ${path}: ${r.error.message}`);
  return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
};
for (const r of plan.registros) {
  const ya = ok(await sb.from('archivos').select('id').eq('path_storage', r.audio.path).limit(1), 'verificar');
  if (ya.length) { console.log('ya existe, salto:', r.feria, r.fila); continue; }
  const reg = ok(await sb.from('registros').insert({
    feria_id: ids[r.feria], fecha_registro: r.fecha, hora_registro: r.hora, categorias_sonido: r.categorias ?? null,
    oferta_endemica: r.oferta_endemica, descripcion: r.descripcion ?? null, estado: 'aprobado',
  }).select('id').single(), 'registro ' + r.fila);
  const meta = { lat: r.lat, lng: r.lng, fuente_coordenadas: r.fuente_coordenadas, fila_excel: r.fila };
  const urlA = await subir('audios', r.audio.path, r.audio.local, 'audio/mpeg');
  ok(await sb.from('archivos').insert({
    registro_id: reg.id, tipo: 'audio', url_storage: urlA, bucket: 'audios', path_storage: r.audio.path,
    nombre_original: r.audio.nombre_original, tamano_bytes: r.audio.bytes, formato: 'mp3',
    duracion_segundos: r.audio.duracion, sample_rate: r.audio.sample_rate, canales: r.audio.canales,
    licencia: LICENCIA, metadatos_tecnicos: meta,
  }), 'archivo audio ' + r.fila);
  for (const f of r.fotos) {
    const urlF = await subir('fotos', f.path, f.local, f.formato === 'png' ? 'image/png' : 'image/jpeg');
    ok(await sb.from('archivos').insert({
      registro_id: reg.id, tipo: 'fotografia', url_storage: urlF, bucket: 'fotos', path_storage: f.path,
      nombre_original: f.nombre_original, tamano_bytes: f.bytes, formato: f.formato,
      ancho_px: f.ancho, alto_px: f.alto, licencia: LICENCIA, metadatos_tecnicos: meta,
    }), 'archivo foto ' + r.fila);
  }
  console.log('OK', r.feria, r.fila);
}
console.log('Listo.');
