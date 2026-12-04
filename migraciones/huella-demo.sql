-- ============================================================
-- CALCULADORA DE HUELLA · «PIDE TU DEMO GRATIS» DE UN CLIC (4 dic 2026)
-- Desde su informe, quien ya dejó su correo pide una demo con un botón.
-- Se avisa a demo@evidran.com una sola vez y se anota cuándo la pidió.
-- Migración de la LANDING; mismo Supabase que la app. Idempotente.
-- Pegar ENTERO en Supabase → SQL Editor → Run, ANTES del Commit + Push.
-- ============================================================

alter table public.huella_contacto add column if not exists demo_pedida_en timestamptz;

comment on column public.huella_contacto.demo_pedida_en is
  'Cuándo pidió una demo desde su informe (botón «Pide tu demo gratis»). Null = no la ha pedido.';
