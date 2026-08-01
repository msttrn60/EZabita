INSERT INTO storage.buckets (id, name, public) VALUES ('tutanaklar', 'tutanaklar', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('yonetmelikler', 'yonetmelikler', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('mesajlar', 'mesajlar', true) ON CONFLICT (id) DO NOTHING;

-- Drop policies if they exist to avoid errors
DROP POLICY IF EXISTS "Allow public storage access for anon and authenticated" ON storage.objects;
DROP POLICY IF EXISTS "Allow public bucket access for anon and authenticated" ON storage.buckets;

CREATE POLICY "Allow public storage access for anon and authenticated" 
ON storage.objects 
FOR ALL 
TO anon, authenticated 
USING (true) 
WITH CHECK (true);

CREATE POLICY "Allow public bucket access for anon and authenticated" 
ON storage.buckets 
FOR ALL 
TO anon, authenticated 
USING (true) 
WITH CHECK (true);
