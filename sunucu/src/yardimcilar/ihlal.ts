import { sorgu } from '../veritabani';

export type IhlalSeviyesi = 'DUSUK' | 'ORTA' | 'KRITIK';
export type IhlalKaynagi = 'KIOSK_KAPI' | 'QR_KAPI' | 'RAMPA_SLA' | 'YONETICI' | 'SISTEM';

export interface YeniIhlalVerisi {
  randevuId?: string | null;
  plaka: string;
  ihlalTipi: string;
  aciklama: string;
  sehir?: string | null;
  seviye?: IhlalSeviyesi;
  cezaPuani?: number;
  kaynak?: IhlalKaynagi;
}

/**
 * Aynı plaka ve ihlal tipi için son 10 dakika içinde mükerrer kayıt oluşturmadan
 * gerçekçi saha ihlal tutanağı kaydeder.
 */
export async function ihlalKaydet(veri: YeniIhlalVerisi) {
  const temizPlaka = veri.plaka.trim().toUpperCase();
  const mevcut = await sorgu(
    `SELECT id FROM ihlal_kayitlari
     WHERE UPPER(REPLACE(plaka, ' ', '')) = UPPER(REPLACE($1, ' ', ''))
       AND ihlal_tipi = $2
       AND COALESCE(randevu_id::text, '') = COALESCE($3::text, '')
       AND tarih >= NOW() - INTERVAL '10 minutes'
     LIMIT 1`,
    [temizPlaka, veri.ihlalTipi, veri.randevuId || null]
  );

  if (mevcut.rows.length > 0) {
    return null;
  }

  const sonuc = await sorgu(
    `INSERT INTO ihlal_kayitlari
      (randevu_id, plaka, ihlal_tipi, aciklama, sehir, seviye, ceza_puani, durum, kaynak)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACIK', $8)
     RETURNING *`,
    [
      veri.randevuId || null,
      temizPlaka,
      veri.ihlalTipi,
      veri.aciklama,
      veri.sehir ? veri.sehir.trim().toUpperCase() : 'GENEL',
      veri.seviye || 'ORTA',
      veri.cezaPuani ?? 15,
      veri.kaynak || 'SISTEM',
    ]
  );

  return sonuc.rows[0];
}

/**
 * Kalkış kapısında randevu saatine göre 30 dk tolerans kontrolü yapar.
 * Tolerans aşılırsa otomatik Kalkış Gecikme İhlali oluşturur.
 */
export async function kalkisGecikmeKontrolEt(
  randevu: { id: string; randevu_tarihi: string | Date; randevu_saati?: string | null },
  plaka: string,
  sehir: string,
  kaynak: 'KIOSK_KAPI' | 'QR_KAPI'
): Promise<{ isGecikme: boolean; gecikmeDakika: number }> {
  try {
    const [saatStr, dakikaStr] = (randevu.randevu_saati || '00:00').split(':');
    const randevuZamani = new Date(randevu.randevu_tarihi);
    randevuZamani.setHours(parseInt(saatStr, 10), parseInt(dakikaStr, 10), 0, 0);

    const farkDakika = Math.floor((Date.now() - randevuZamani.getTime()) / (1000 * 60));
    if (farkDakika > 30) {
      const kritikMi = farkDakika >= 120;
      await ihlalKaydet({
        randevuId: randevu.id,
        plaka,
        ihlalTipi: 'Kalkış Gecikme İhlali',
        aciklama: `Randevu saatinden ${farkDakika} dakika sonra ${sehir} kalkış kapısına giriş yapıldı.`,
        sehir,
        seviye: kritikMi ? 'KRITIK' : 'ORTA',
        cezaPuani: kritikMi ? 30 : 15,
        kaynak,
      });
      return { isGecikme: true, gecikmeDakika: farkDakika };
    }
  } catch (e) {
    console.warn('Gecikme saat kontrolü atlandı:', e);
  }
  return { isGecikme: false, gecikmeDakika: 0 };
}

