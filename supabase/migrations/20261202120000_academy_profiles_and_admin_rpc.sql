-- Pearlshore Academy profile and administrator authorization schema.
-- Apply this migration in the Supabase project used by js/supabase.js.
-- To grant an administrator, insert that Auth user's UUID into
-- public.academy_admins using the Supabase SQL editor as the project owner.

CREATE TABLE IF NOT EXISTS public.academy_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.academy_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.academy_admins FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS public.academy_student_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  class_level text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT academy_student_profiles_full_name_length
    CHECK (char_length(full_name) <= 200),
  CONSTRAINT academy_student_profiles_class_level_length
    CHECK (class_level IS NULL OR char_length(class_level) <= 100)
);

ALTER TABLE public.academy_student_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.academy_student_profiles FROM anon, authenticated;
GRANT SELECT ON TABLE public.academy_student_profiles TO authenticated;
GRANT UPDATE (full_name, class_level)
  ON TABLE public.academy_student_profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.academy_admins AS admins
    WHERE admins.user_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION public.is_current_user_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_current_user_admin() TO authenticated;

DROP POLICY IF EXISTS "Students can read their own profile"
  ON public.academy_student_profiles;
CREATE POLICY "Students can read their own profile"
  ON public.academy_student_profiles
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Admins can read all student profiles"
  ON public.academy_student_profiles;
CREATE POLICY "Admins can read all student profiles"
  ON public.academy_student_profiles
  FOR SELECT TO authenticated
  USING ((SELECT public.is_current_user_admin()));

DROP POLICY IF EXISTS "Admins can update student profiles"
  ON public.academy_student_profiles;
CREATE POLICY "Admins can update student profiles"
  ON public.academy_student_profiles
  FOR UPDATE TO authenticated
  USING ((SELECT public.is_current_user_admin()))
  WITH CHECK ((SELECT public.is_current_user_admin()));

-- Automatically create a basic profile when a new Auth user registers.
CREATE OR REPLACE FUNCTION public.create_academy_student_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.academy_student_profiles (user_id, full_name)
  VALUES (
    NEW.id,
    left(coalesce(nullif(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''), ''), 200)
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.create_academy_student_profile() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created_academy_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_academy_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.create_academy_student_profile();
