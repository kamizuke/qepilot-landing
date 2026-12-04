-- ============================================================
-- CALCULADORA DE HUELLA · «¿TENÉIS ALGUNA CERTIFICACIÓN?» (4 dic 2026)
-- Pregunta opcional de un clic en el informe. Dice a quién llamar primero:
-- con 14001/9001 hay que pasar a 2026; «en proceso», está montando el sistema.
-- Se puede cambiar; solo la primera respuesta avisa a demo@evidran.com.
-- Migración de la LANDING; mismo Supabase que la app. Idempotente.
-- Pegar ENTERO en Supabase → SQL Editor → Run, ANTES del Commit + Push.
-- ============================================================

alter table public.huella_contacto add column if not exists certificacion text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'huella_contacto_certificacion_chk') then
    alter table public.huella_contacto add constraint huella_contacto_certificacion_chk
      check (certificacion is null or certificacion in ('14001', '9001', 'ambas', 'proceso', 'ninguna'));
  end if;
end $$;

comment on column public.huella_contacto.certificacion is
  'Lo que contestó en el informe: 14001, 9001, ambas, proceso o ninguna. Null = no ha contestado.';
