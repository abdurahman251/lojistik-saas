import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

export const havuz = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:lojistiksaas@db.nkilyhxlygprpjcsltef.supabase.co:5432/postgres',
  ssl: { rejectUnauthorized: false },
  max: 8,
  idleTimeoutMillis: 30000, // 30 saniye boşta kalırsa kapat
  keepAlive: true,
});

// Boşta kalan bağlantı koptuğunda sunucunun çökmesini engelle
havuz.on('error', (err) => {
  console.warn('Havuzdaki pasif bağlantı kapandı veya yenilendi:', err.message);
});

// Sunucu ayağa kalktığında ilk bağlantıları kur ve şemayı güncelle
async function semaHazirla() {
  try {
    await havuz.query(`
      ALTER TABLE randevular 
        ADD COLUMN IF NOT EXISTS irsaliye_no VARCHAR(50),
        ADD COLUMN IF NOT EXISTS yuk_cinsi VARCHAR(100),
        ADD COLUMN IF NOT EXISTS tonaj_kg NUMERIC,
        ADD COLUMN IF NOT EXISTS palet_sayisi INTEGER,
        ADD COLUMN IF NOT EXISTS muhur_no VARCHAR(50),
        ADD COLUMN IF NOT EXISTS sofor_imzasi TEXT,
        ADD COLUMN IF NOT EXISTS irsaliye_tarihi TIMESTAMP WITH TIME ZONE,
        ADD COLUMN IF NOT EXISTS irsaliye_durumu VARCHAR(30) DEFAULT 'YOK',
        ADD COLUMN IF NOT EXISTS park_yeri VARCHAR(20),
        ADD COLUMN IF NOT EXISTS park_giris_zamani TIMESTAMP WITH TIME ZONE,
        ADD COLUMN IF NOT EXISTS son_enlem DOUBLE PRECISION,
        ADD COLUMN IF NOT EXISTS son_boylam DOUBLE PRECISION,
        ADD COLUMN IF NOT EXISTS konum_guncelleme TIMESTAMP WITH TIME ZONE,
        ADD COLUMN IF NOT EXISTS yuk_id UUID,
        ADD COLUMN IF NOT EXISTS navlun_tl NUMERIC DEFAULT 0,
        DROP COLUMN IF EXISTS evrak_durumu;
      CREATE TABLE IF NOT EXISTS yuk_havuzu (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        musteri_adi VARCHAR(150) NOT NULL,
        kalkis_sehri VARCHAR(50) NOT NULL,
        varis_sehri VARCHAR(50) NOT NULL,
        yuk_cinsi VARCHAR(120) NOT NULL,
        tonaj_kg NUMERIC NOT NULL,
        palet_sayisi INTEGER NOT NULL DEFAULT 1,
        navlun_tl NUMERIC DEFAULT 0,
        oncelik VARCHAR(20) DEFAULT 'NORMAL',
        notlar TEXT,
        durum VARCHAR(30) DEFAULT 'HAVUZDA',
        atanan_tir_id UUID,
        atanan_plaka VARCHAR(30),
        randevu_id UUID,
        olusturulma_tarihi TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        atanma_tarihi TIMESTAMP WITH TIME ZONE,
        teslim_tarihi TIMESTAMP WITH TIME ZONE
      );
      ALTER TABLE yuk_havuzu
        ADD COLUMN IF NOT EXISTS baslangic_tarihi DATE DEFAULT CURRENT_DATE,
        ADD COLUMN IF NOT EXISTS bitis_tarihi DATE DEFAULT (CURRENT_DATE + INTERVAL '3 days');
      CREATE INDEX IF NOT EXISTS idx_yuk_havuzu_durum ON yuk_havuzu (durum, olusturulma_tarihi DESC);
      CREATE INDEX IF NOT EXISTS idx_randevular_olusturulma ON randevular (olusturulma_tarihi DESC);
      CREATE INDEX IF NOT EXISTS idx_randevular_durum ON randevular (durum);
      ALTER TABLE ihlal_kayitlari
        ADD COLUMN IF NOT EXISTS sehir VARCHAR(50),
        ADD COLUMN IF NOT EXISTS seviye VARCHAR(20) DEFAULT 'ORTA',
        ADD COLUMN IF NOT EXISTS ceza_puani INTEGER DEFAULT 15,
        ADD COLUMN IF NOT EXISTS durum VARCHAR(20) DEFAULT 'ACIK',
        ADD COLUMN IF NOT EXISTS kaynak VARCHAR(30) DEFAULT 'SISTEM',
        ADD COLUMN IF NOT EXISTS cozum_notu TEXT,
        ADD COLUMN IF NOT EXISTS cozulme_tarihi TIMESTAMP WITH TIME ZONE,
        ADD COLUMN IF NOT EXISTS itiraz_nedeni TEXT,
        ADD COLUMN IF NOT EXISTS itiraz_tarihi TIMESTAMP WITH TIME ZONE,
        ADD COLUMN IF NOT EXISTS itiraz_sonucu VARCHAR(30);
      CREATE INDEX IF NOT EXISTS idx_ihlal_tarih ON ihlal_kayitlari (tarih DESC);
      CREATE INDEX IF NOT EXISTS idx_ihlal_plaka ON ihlal_kayitlari (plaka);
      UPDATE ihlal_kayitlari
        SET seviye = 'KRITIK', ceza_puani = 40, sehir = COALESCE(sehir, 'IZMIR'), kaynak = COALESCE(kaynak, 'KIOSK_KAPI'), durum = COALESCE(durum, 'ACIK')
        WHERE (ihlal_tipi ILIKE '%Rota%' OR ihlal_tipi ILIKE '%Şehir%') AND sehir IS NULL;
      UPDATE ihlal_kayitlari
        SET seviye = COALESCE(seviye, 'ORTA'), ceza_puani = COALESCE(ceza_puani, 15), sehir = COALESCE(sehir, 'ISTANBUL'), kaynak = COALESCE(kaynak, 'KIOSK_KAPI'), durum = COALESCE(durum, 'ACIK')
        WHERE sehir IS NULL;
    `);
    console.log('✓ Supabase randevular ve ihlal_kayitlari şeması hazır.');
  } catch (err: any) {
    console.warn('Şema güncelleme bildirimi:', err.message);
  }
}

Promise.all([
  havuz.query('SELECT 1'),
  havuz.query('SELECT 1'),
  havuz.query('SELECT 1'),
  havuz.query('SELECT 1'),
]).then(() => {
  console.log('✓ Supabase 4 bağlantılı sıcak havuz hazır.');
  semaHazirla();
}).catch((err) => {
  console.error('Havuz ön ısıtma hatası:', err.message);
});

export const sorgu = (metin: string, parametreler?: any[]) => havuz.query(metin, parametreler);

export default havuz;

