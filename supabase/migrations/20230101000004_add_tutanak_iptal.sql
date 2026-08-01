-- Tutanak iptal sistemi için yeni kolonlar
-- Bu migration tutanaklar tablosuna iptal bilgisi alanlarını ekler.

ALTER TABLE public.tutanaklar
  ADD COLUMN IF NOT EXISTS iptal_edildi boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS iptal_nedeni text,
  ADD COLUMN IF NOT EXISTS iptal_tarihi text,
  ADD COLUMN IF NOT EXISTS iptal_eden_kullanici text;

-- İptal edilen tutanakları hızlı sorgulamak için index
CREATE INDEX IF NOT EXISTS idx_tutanaklar_iptal_edildi
  ON public.tutanaklar (iptal_edildi);
