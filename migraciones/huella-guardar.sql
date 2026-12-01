-- ============================================================
-- CALCULADORA DE HUELLA · FASE 2: «GUÁRDALO PARA SEGUIR LUEGO» (1 dic 2026)
-- Quien no tiene todos los datos deja su correo a mitad del cálculo y recibe
-- un enlace (evidran.com/huella/seguir/<enlace>) que vuelve a abrir la
-- calculadora tal como la dejó. El contacto se recoge aunque no termine.
--
-- Se guarda en huella_contacto con tipo = 'guardado': lleva el formulario a
-- medias (borrador) y no tiene cálculo. Lo borra el mismo cron de 24 meses.
-- Migración de la LANDING; mismo Supabase que la app. Idempotente.
-- Pegar ENTERO en Supabase → SQL Editor → Run, ANTES del Commit + Push.
-- ============================================================

alter table public.huella_contacto add column if not exists tipo text not null default 'informe';
alter table public.huella_contacto add column if not exists borrador jsonb;
alter table public.huella_contacto alter column calculo_id drop not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'huella_contacto_tipo_chk') then
    alter table public.huella_contacto add constraint huella_contacto_tipo_chk check (
      (tipo = 'informe' and calculo_id is not null) or (tipo = 'guardado' and borrador is not null)
    );
  end if;
end $$;
