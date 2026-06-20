-- 1. Tablo varlığını ve sütun sayılarını kontrol et
SELECT 
    table_name as "Tablo Adı",
    (SELECT count(*) FROM information_schema.columns WHERE table_name = t.table_name) as "Sütun Sayısı"
FROM information_schema.tables t
WHERE table_schema = 'public' 
  AND table_name IN ('users', 'tutanaklar', 'yonetmelikler', 'messages')
ORDER BY table_name;

-- 2. Örnek admin kullanıcısı oluşturuldu mu kontrol et
SELECT id, username, first_name, last_name, admin 
FROM public.users 
WHERE username = 'admin';

-- 3. Hangi tabloların Realtime (Anlık Güncelleme) kapsamında olduğunu kontrol et
SELECT * 
FROM pg_publication_tables 
WHERE pubname = 'supabase_realtime';
