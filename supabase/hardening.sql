-- La Feria Infinita — endurecimiento de seguridad
-- Ejecutar en Supabase > SQL Editor. Orden: 1) este script, 2) probar formulario, 3) borrar datos de prueba.

-- 1) Quitar SOLO las policies inseguras (según pg_policies del 2026-12-11).
--    Se conservan: lecturas de lo aprobado, policies de moderadores, glosario, espiral_capas.
drop policy if exists all_ferias            on ferias;
drop policy if exists all_registros         on registros;
drop policy if exists upsert_contribuyentes on contribuyentes;
drop policy if exists "contribuir archivo"  on archivos;

alter table ferias         enable row level security;
alter table registros      enable row level security;
alter table contribuyentes enable row level security;
alter table archivos       enable row level security;
-- contribuyentes queda sin policies: nadie con anon key puede leerla ni escribirla.

-- 3) Envío controlado: una función que siempre crea todo como 'pendiente'
create or replace function enviar_feria(
  p_nombre        text,
  p_ciudad        text,
  p_pais          text,
  p_lat           float,
  p_lng           float,
  p_descripcion   text,
  p_autorizo_cc   boolean,
  p_contribuyente text default null,
  p_email         text default null
) returns json
language plpgsql
security definer
set search_path = public
as $fn$
declare
  v_contrib uuid;
  v_feria   uuid;
  v_reg     uuid;
begin
  if coalesce(trim(p_nombre),'') = '' or length(p_nombre) > 120 then raise exception 'Nombre inválido'; end if;
  if coalesce(trim(p_ciudad),'') = '' or length(p_ciudad) > 120 then raise exception 'Ciudad inválida'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180
     or (p_lat = 0 and p_lng = 0) then raise exception 'Coordenadas inválidas'; end if;
  if p_autorizo_cc is not true then raise exception 'Se requiere autorización de licencia'; end if;
  if length(coalesce(p_descripcion,'')) > 2000 then raise exception 'Descripción demasiado larga'; end if;

  insert into contribuyentes (nombre, email, pais, autorizo_cc, autorizo_publicacion)
  values (coalesce(nullif(trim(p_contribuyente),''), 'Anónimo'),
          coalesce(nullif(trim(p_email),''), 'anon_' || gen_random_uuid() || '@feriainfinita.cl'),
          p_pais, true, true)
  returning id into v_contrib;

  insert into ferias (nombre, escala, ciudad, pais, lat, lng, descripcion, estado)
  values (trim(p_nombre), 'municipal', trim(p_ciudad), p_pais, p_lat, p_lng, p_descripcion, 'pendiente')
  returning id into v_feria;

  insert into registros (feria_id, contribuyente_id, descripcion, estado)
  values (v_feria, v_contrib, p_descripcion, 'pendiente')
  returning id into v_reg;

  return json_build_object('feria_id', v_feria, 'registro_id', v_reg);
end;
$fn$;

create or replace function adjuntar_archivo(
  p_registro_id uuid, p_tipo text, p_url text, p_bucket text,
  p_path text, p_nombre text, p_bytes bigint, p_formato text
) returns void
language plpgsql
security definer
set search_path = public
as $fn$
begin
  if p_bucket not in ('audios','fotos') then raise exception 'Bucket inválido'; end if;
  if not exists (select 1 from registros
                 where id = p_registro_id and estado = 'pendiente'
                   and creado_en > now() - interval '15 minutes') then
    raise exception 'Registro no admite archivos';
  end if;
  insert into archivos (registro_id, tipo, url_storage, bucket, path_storage, nombre_original, tamano_bytes, formato)
  values (p_registro_id, p_tipo::tipo_archivo, p_url, p_bucket, p_path, p_nombre, p_bytes, p_formato);
end;
$fn$;

revoke all on function enviar_feria(text,text,text,float,float,text,boolean,text,text) from public;
revoke all on function adjuntar_archivo(uuid,text,text,text,text,text,bigint,text) from public;
grant execute on function enviar_feria(text,text,text,float,float,text,boolean,text,text) to anon, authenticated;
grant execute on function adjuntar_archivo(uuid,text,text,text,text,text,bigint,text) to anon, authenticated;

-- 4) Límites en Storage (tamaño y tipo) a nivel de bucket
update storage.buckets set file_size_limit = 52428800,
  allowed_mime_types = array['audio/mpeg','audio/wav','audio/x-wav','audio/mp4','audio/x-m4a','audio/ogg','audio/flac']
  where id = 'audios';
update storage.buckets set file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg','image/png','image/webp']
  where id = 'fotos';
