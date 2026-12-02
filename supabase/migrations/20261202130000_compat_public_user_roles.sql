-- Pearlshore Academy migration compatibility layer for public.user.roles.
-- This migration does not recreate or delete existing role/profile data.
-- Apply this SQL in the Supabase project used by js/supabase.js.

CREATE SCHEMA IF NOT EXISTS public;
CREATE SCHEMA IF NOT EXISTS "user";

ALTER TABLE IF EXISTS "user".roles
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users (id) ON DELETE CASCADE;

CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM "user".roles AS roles
    WHERE roles.user_id = (SELECT auth.uid())
      AND lower(trim(coalesce(to_jsonb(roles)->>'role', ''))) IN ('admin', 'administrator')
  );
$$;

REVOKE ALL ON FUNCTION public.is_current_user_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_current_user_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.academy_admin_role()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM "user".roles AS roles
    WHERE roles.user_id = (SELECT auth.uid())
      AND lower(trim(coalesce(to_jsonb(roles)->>'role', ''))) IN ('admin', 'administrator')
  );
$$;

REVOKE ALL ON FUNCTION public.academy_admin_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.academy_admin_role() TO authenticated;
