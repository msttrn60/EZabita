ALTER TABLE public.users ADD COLUMN IF NOT EXISTS profile_picture text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS tc_no text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS baba_adi text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS clothing_sizes jsonb DEFAULT '{}'::jsonb;