"""Lee el Excel + audios + fotos y genera importar/plan.json con archivos limpios.
No toca Supabase. Uso: python3 scripts/preparar_importacion.py"""
import json, os, re, shutil, subprocess, unicodedata, datetime
import openpyxl
from PIL import Image, ImageOps

A, I, OUT = 'audios-importar', 'img-importar', 'importar'
EXCEL = f'{A}/Feria infinito - Base de datos.xlsx'

def norm(s):
    s = unicodedata.normalize('NFC', s).replace('​', '')
    return re.sub(r'\s+', ' ', s).strip().lower()

def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')

def dms(v, ref):
    d = float(v[0]) + float(v[1]) / 60 + float(v[2]) / 3600
    return -d if ref in 'SW' else d

def exif_gps(path):
    try:
        g = Image.open(path).getexif().get_ifd(0x8825)
        return (round(dms(g[2], g[1]), 6), round(dms(g[4], g[3]), 6)) if g else None
    except Exception:
        return None

def hora(h):
    if isinstance(h, datetime.time):
        return h.strftime('%H:%M')
    return f'{int(h):02d}:{round((h - int(h)) * 100):02d}'   # 12.12 -> 12:12

FERIA = {  # nombre en el Excel -> nombre en la base
    'Feria Tripartita (BOL, CH y PE)': 'Feria Tripartita',
}
# Ajustes decididos con Seba (2026-12-11)
AUDIO_ALT = {'robinson rojas 1.mp3': 'Robinson-Rojas.mp3',
             'robinson rojas 2.mp3': 'Robinson-Rojas-2 (1).mp3'}
FOTOS_ALT = {4: [], 5: ['IMG_20250706_121013.jpg'],
             6: ['IMG_20250706_122359.jpg', 'IMG_20250706_122411.jpg']}  # solo El Alto

wb = openpyxl.load_workbook(EXCEL, data_only=True)
rows = [r for r in list(wb.active.iter_rows(values_only=True))[1:] if r[0] is not None]
afiles = {norm(f): f for f in os.listdir(A)}
ifiles = {norm(f): f for f in os.listdir(I)}
for d in ('audios', 'fotos'):
    os.makedirs(f'{OUT}/{d}', exist_ok=True)

registros, avisos, seq = [], [], {}
for r in rows:
    num, feria = int(r[0]), FERIA.get(r[1].strip(), r[1].strip())
    seq[feria] = seq.get(feria, 0) + 1
    k = seq[feria]
    key = norm(r[11]); real = afiles.get(key) or afiles.get(norm(AUDIO_ALT.get(key, '')))
    if not real: avisos.append(f'fila {num}: sin audio ({r[11]})'); continue
    base = f'{slug(feria)}/{k:02d}'
    # audio
    dst = f'{OUT}/audios/{slug(feria)}-{k:02d}.mp3'
    shutil.copy(f'{A}/{real}', dst)
    p = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-print_format', 'json',
        '-show_format', '-show_streams', dst]))
    st = p['streams'][0]
    audio = dict(local=dst, path=f'{base}.mp3', nombre_original=real.replace('​', ''),
                 bytes=os.path.getsize(dst), duracion=round(float(p['format']['duration']), 2),
                 sample_rate=int(st['sample_rate']), canales=int(st['channels']))
    # fotos
    nombres = FOTOS_ALT[num] if (feria == 'Feria 16 de Julio' and num in FOTOS_ALT) else [r[10]]
    fotos, gps = [], None
    for j, nom in enumerate(nombres, 1):
        rf = ifiles.get(norm(nom))
        if not rf: avisos.append(f'fila {num}: sin foto ({nom})'); continue
        src = f'{I}/{rf}'
        g = exif_gps(src); gps = gps or g
        ext = rf.rsplit('.', 1)[1].lower()
        if ext in ('jpg', 'jpeg'):
            dstf = f'{OUT}/fotos/{slug(feria)}-{k:02d}-{j}.jpg'
            im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
            im.save(dstf, 'JPEG', quality=88)           # sin EXIF
            ext2 = 'jpg'
        else:
            dstf = f'{OUT}/fotos/{slug(feria)}-{k:02d}-{j}.{ext}'
            shutil.copy(src, dstf); ext2 = ext
        w, h = Image.open(dstf).size
        fotos.append(dict(local=dstf, path=f'{base}-{j}.{ext2}', nombre_original=rf,
                          bytes=os.path.getsize(dstf), ancho=w, alto=h, formato=ext2))
    coord, fuente = (gps, 'exif_foto') if gps else (tuple(float(x) for x in r[9].split(',')), 'excel')
    registros.append(dict(fila=num, feria=feria, fecha=r[5].date().isoformat(), hora=hora(r[6]),
        lat=coord[0], lng=coord[1], fuente_coordenadas=fuente,
        tipo_instalacion={'Instalación mixta': 'mixta', 'Instalación movil': 'movil', 'Instalación fija': 'fija'}[r[4]],
        escala=r[2].strip().lower(), dias=[d.strip() for d in r[3].split(',')],
        ciudad=r[7], pais=r[8], categorias=['pregoneo'],   # 'Perifoneo' -> pregoneo (decisión de Seba)
        oferta_endemica=(r[14] or '').strip() or None, audio=audio, fotos=fotos))

elalto = [x for x in registros if x['feria'] == 'Feria 16 de Julio' and x['fuente_coordenadas'] == 'exif_foto']
centro = (round(sum(x['lat'] for x in elalto) / len(elalto), 6), round(sum(x['lng'] for x in elalto) / len(elalto), 6))
json.dump(dict(registros=registros, centro_el_alto=centro), open(f'{OUT}/plan.json', 'w'), ensure_ascii=False, indent=1)
print(len(registros), 'registros;', sum(len(x['fotos']) for x in registros), 'fotos; centro El Alto', centro, f'({len(elalto)} puntos EXIF)')
print('avisos:', avisos or 'ninguno')
for x in registros: print(x['fila'], x['feria'], x['fecha'], x['hora'], x['fuente_coordenadas'], x['audio']['duracion'], 's', len(x['fotos']), 'foto(s)')
