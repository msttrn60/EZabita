ALTER TABLE public.users ADD COLUMN IF NOT EXISTS profile_picture text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS session_token text;
ALTER TABLE public.tutanaklar ADD COLUMN IF NOT EXISTS olusturan text;
