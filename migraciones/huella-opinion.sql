-- ============================================================
-- CALCULADORA DE HUELLA · «¿RECOMENDARÍAS ESTA CALCULADORA?» (4 dic 2026)
-- Al final del informe: sí/no y un comentario opcional. Una respuesta por
-- informe; se avisa a demo@evidran.com. Lo borra el mismo cron de 24 meses
-- (va en la fila del contacto).
-- Migración de la LANDING; mismo Supabase que la app. Idempotente.
-- Pegar ENTERO en Supabase → SQL Editor → Run, ANTES del Commit + Push.
-- ============================================================

alter table public.huella_contacto add column if not exists recomendaria boolean;
alter table public.huella_contacto add column if not exists opinion text;
alter table public.huella_contacto add column if not exists opinion_en timestamptz;

comment on column public.huella_contacto.recomendaria is '¿Recomendaría la calculadora a un colega? Null = no ha contestado.';
comment on column public.huella_contacto.opinion is 'Comentario opcional al contestar (máx. 1000 caracteres).';
comment on column public.huella_contacto.opinion_en is 'Cuándo contestó. Solo se admite una respuesta por informe.';
