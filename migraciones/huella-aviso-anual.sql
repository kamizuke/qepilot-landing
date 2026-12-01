-- ============================================================
-- CALCULADORA DE HUELLA · FASE 2: AVISO ANUAL DE FACTORES NUEVOS (1 dic 2026)
-- Cuando la calculadora de la web tiene los factores de un año nuevo del
-- MITECO, el cron diario de Vercel avisa por correo a quien lo aceptó
-- (acepta_novedades, correo confirmado, sin baja). Una vez por correo y año.
--
-- aviso_anio: último año de factores del que ya sabe (por haber calculado con
--   ellos o por haber recibido el aviso). Los contactos de antes quedan en 2025,
--   el último año que tiene hoy la calculadora: no se les avisa de nada viejo.
-- baja_hash: sha256 del enlace de baja que lleva cada aviso.
-- Migración de la LANDING; mismo Supabase que la app. Idempotente.
-- Pegar ENTERO en Supabase → SQL Editor → Run, ANTES del Commit + Push.
-- ============================================================

alter table public.huella_contacto add column if not exists aviso_anio int;
update public.huella_contacto set aviso_anio = 2025 where aviso_anio is null;
alter table public.huella_contacto alter column aviso_anio set default 2025;
alter table public.huella_contacto alter column aviso_anio set not null;

alter table public.huella_contacto add column if not exists baja_hash text;
create index if not exists huella_contacto_baja_idx on public.huella_contacto (baja_hash);
create index if not exists huella_contacto_aviso_idx on public.huella_contacto (aviso_anio) where acepta_novedades and baja_en is null;
