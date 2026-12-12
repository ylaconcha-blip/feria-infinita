"""Genera importar-2/plan.json desde importar-2/hoja_tanda2.csv (solo audios). No toca Supabase."""
import csv, json, os, re, shutil, subprocess, unicodedata
A, OUT = 'audios-importar-2', 'importar-2'
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()).strip('-')
os.makedirs(f'{OUT}/audios', exist_ok=True)
seq, regs = {}, []
for r in csv.DictReader(open(f'{OUT}/hoja_tanda2.csv', encoding='utf-8')):
    k = seq[r['feria']] = seq.get(r['feria'], 0) + 1
    src = f"{A}/{r['archivo']}"
    dst = f"{OUT}/audios/{slug(r['feria'])}-t2-{k:02d}.mp3"
    shutil.copy(src, dst)
    p = json.loads(subprocess.check_output(['ffprobe','-v','error','-print_format','json','-show_format','-show_streams',dst]))
    st = p['streams'][0]
    regs.append(dict(fila=f"t2-{k}", feria=r['feria'], fecha=None, hora=None, lat=float(r['lat']), lng=float(r['lng']),
        fuente_coordenadas=r['nota_coordenada'], tipo_instalacion=None, escala='municipal', dias=None,
        ciudad=r['ciudad'], pais=r['pais'], categorias=None, oferta_endemica=None, descripcion=r['descripcion'] or None,
        audio=dict(local=dst, path=f"{slug(r['feria'])}/t2-{k:02d}.mp3", nombre_original=r['archivo'],
                   bytes=os.path.getsize(dst), duracion=round(float(p['format']['duration']), 2),
                   sample_rate=int(st['sample_rate']), canales=int(st['channels'])), fotos=[]))
json.dump(dict(registros=regs, agregar_solamente=True), open(f'{OUT}/plan.json', 'w'), ensure_ascii=False, indent=1)
print(len(regs), 'registros;', sorted({r['feria'] for r in regs}))
