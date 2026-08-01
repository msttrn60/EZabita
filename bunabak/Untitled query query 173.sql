-- 1. Kullanıcılar Tablosu (App.js ve UserManagement için)
CREATE TABLE IF NOT EXISTS public.users (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    username text UNIQUE NOT NULL,
    password text NOT NULL,
    first_name text,
    last_name text,
    rank text,
    sicil text,
    admin boolean DEFAULT false, -- Yönetici yetkisi
    can_send_message boolean DEFAULT true, -- Mesaj gönderme yetkisi
    created_at timestamptz DEFAULT now()
);

-- 2. Tutanaklar Tablosu (Tüm ceza ve tespit işlemleri için)
CREATE TABLE IF NOT EXISTS public.tutanaklar (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    seri_no text NOT NULL,
    turu text NOT NULL,
    adi_soyadi text,
    tarih text,
    pdf_uri text,
    yazan_kullanici text,
    detaylar jsonb DEFAULT '{}'::jsonb, -- Formdaki tüm ek alanları burada saklar
    onizleme_resmi text,
    eklenme_tarihi timestamptz DEFAULT now()
);

-- 3. Yönetmelikler Tablosu (YonetmelikEkle ve YonetmelikScreen için)
CREATE TABLE IF NOT EXISTS public.yonetmelikler (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    baslik text NOT NULL,
    aciklama text,
    dosya_adi text,
    dosya_uri text,
    dosya_tipi text,
    dosya_boyutu bigint,
    tur text, -- PDF, Resim vb.
    eklenme_tarihi timestamptz DEFAULT now()
);

-- 4. Mesajlar Tablosu (MesajScreen ve Realtime sohbet için)
CREATE TABLE IF NOT EXISTS public.messages (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    content text,
    sender jsonb NOT NULL, -- {username: '...', fullName: '...'}
    attachment jsonb,
    read_by text[] DEFAULT '{}', -- Okuyan kullanıcıların kullanıcı adları
    deleted_for text[] DEFAULT '{}', -- Mesajı kendinden silen kullanıcılar
    reactions jsonb DEFAULT '[]'::jsonb,
    created_at timestamptz DEFAULT now()
);

-- Realtime'ı (Anlık Güncelleme) Etkinleştir
-- Bu komutlar uygulamanızın Mesajlar ve Tutanaklar listesini anlık yenilemesini sağlar.
ALTER PUBLICATION supabase_realtime ADD TABLE users;
ALTER PUBLICATION supabase_realtime ADD TABLE tutanaklar;
ALTER PUBLICATION supabase_realtime ADD TABLE yonetmelikler;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- Örnek Admin Kullanıcısı (Giriş yapabilmeniz için)
INSERT INTO public.users (username, password, first_name, last_name, rank, sicil, admin)
VALUES ('admin', 'password', 'Admin', 'Kullanıcı', 'Müdür', '0001', true)
ON CONFLICT (username) DO NOTHING;
