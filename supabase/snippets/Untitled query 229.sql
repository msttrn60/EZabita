-- 1. anon ve authenticated rollerine tablolarda işlem yapma yetkisi ver
GRANT ALL PRIVILEGES ON TABLE public.users TO anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.tutanaklar TO anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.yonetmelikler TO anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.messages TO anon, authenticated;

-- 2. Eğer tablolarda otomatik artan ID'ler (sequence) varsa onlara da yetki tanımla
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- 3. Tabloların üzerindeki RLS (Row Level Security) güvenliğini test aşaması için devre dışı bırak
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutanaklar DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.yonetmelikler DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages DISABLE ROW LEVEL SECURITY;