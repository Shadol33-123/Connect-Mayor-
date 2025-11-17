-- migration_plan_status.sql
-- Adds plan_status to users_profile and global app_settings toggle for monetization
BEGIN;
ALTER TABLE public.users_profile ADD COLUMN IF NOT EXISTS plan_status text DEFAULT 'free';
-- Simple constraint (optional future enforcement)
-- ALTER TABLE public.users_profile ADD CONSTRAINT plan_status_check CHECK (plan_status IN ('free','premium'));
CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz DEFAULT now()
);
INSERT INTO public.app_settings (key,value) VALUES ('monetization_enabled','false') ON CONFLICT (key) DO NOTHING;
COMMIT;
