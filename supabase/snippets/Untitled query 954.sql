-- 1. Herkesin (anonim ve giriş yapmış kullanıcıların) bucket oluşturabilmesine ve dosya yükleyebilmesine izin veren politikaları tanımla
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