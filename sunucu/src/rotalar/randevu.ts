import { Router, Request, Response } from 'express';
import { sorgu } from '../veritabani';
import { kimlikDogrula, YetkiliRequest } from '../middleware/auth';

export const randevuRouter = Router();

// Randevu işlemlerinde oturum doğrulaması zorunludur
randevuRouter.use(kimlikDogrula);

// GET /api/randevu/aktif - Sürücünün aktif randevusunu sorgula
randevuRouter.get('/aktif', async (req: Request, res: Response): Promise<void> => {
  try {
    const { tirId, plaka } = req.query;

    if (!tirId && !plaka) {
      res.status(400).json({ basarili: false, mesaj: 'tirId veya plaka gereklidir.' });
      return;
    }

    const temizPlaka = plaka ? plaka.toString().trim() : '';

    const sonuc = await sorgu(
      `SELECT * FROM randevular 
       WHERE (tir_id = $1 OR LOWER(REPLACE(plaka, ' ', '')) = LOWER(REPLACE($2, ' ', '')))
         AND durum NOT IN ('TAMAMLANDI', 'IPTAL')
       ORDER BY olusturulma_tarihi DESC 
       LIMIT 1`,
      [tirId || null, temizPlaka]
    );

    if (sonuc.rows.length === 0) {
      res.json({ basarili: true, aktifRandevu: null });
      return;
    }

    res.json({
      basarili: true,
      aktifRandevu: sonuc.rows[0],
    });
  } catch (error: any) {
    console.error('Aktif Randevu Sorgu Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Aktif randevu sorgulanamadı.' });
  }
});

// GET /api/randevu/yuk-havuzu - Sürücünün seçebileceği açık yük emirlerini listeler
randevuRouter.get('/yuk-havuzu', async (req: Request, res: Response): Promise<void> => {
  try {
    const sonuc = await sorgu(
      `SELECT id, musteri_adi, kalkis_sehri, varis_sehri, yuk_cinsi, tonaj_kg, palet_sayisi,
              navlun_tl, oncelik, notlar, durum, olusturulma_tarihi,
              TO_CHAR(COALESCE(baslangic_tarihi, CURRENT_DATE), 'YYYY-MM-DD') AS baslangic_tarihi,
              TO_CHAR(COALESCE(bitis_tarihi, CURRENT_DATE + INTERVAL '3 days'), 'YYYY-MM-DD') AS bitis_tarihi
       FROM yuk_havuzu
       WHERE durum = 'HAVUZDA'
         AND COALESCE(bitis_tarihi, CURRENT_DATE + INTERVAL '3 days') >= CURRENT_DATE
       ORDER BY CASE WHEN oncelik = 'ACIL' THEN 0 ELSE 1 END, olusturulma_tarihi DESC`
    );

    res.json({
      basarili: true,
      yukler: sonuc.rows.map((r) => ({
        ...r,
        tonaj_kg: Number(r.tonaj_kg),
        navlun_tl: Number(r.navlun_tl || 0),
      })),
    });
  } catch (error: any) {
    console.error('Sürücü Yük Havuzu Sorgu Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Yük havuzu listelenemedi.' });
  }
});

// POST /api/randevu/yuk-ustlen/:id - Sürücü havuzdaki yükü üstlenir ve kapı giriş saatini seçer (QR + Randevu otomatik oluşur)
randevuRouter.post('/yuk-ustlen/:id', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const yukId = String(req.params.id || '').trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(yukId)) {
      res.status(404).json({ basarili: false, mesaj: 'Yük emri bulunamadı.' });
      return;
    }

    const {
      tirId,
      plaka,
      randevuTarihi,
      randevuSaati,
      soforAdSoyad,
      soforTelefon,
    } = req.body;

    const netPlaka = String(plaka || req.kullanici?.plaka || '').trim().toUpperCase();
    const netTirId = tirId || req.kullanici?.id || null;

    if (!netPlaka || !randevuTarihi || !randevuSaati || !soforAdSoyad || !soforTelefon) {
      res.status(400).json({
        basarili: false,
        mesaj: 'Kapı giriş tarihi, saati ve sürücü iletişim bilgileri zorunludur.',
      });
      return;
    }

    // 1. Mükerrer Randevu Engeli: Aynı plakanın bitmemiş aktif randevusu var mı?
    const aktifKontrol = await sorgu(
      `SELECT id FROM randevular 
       WHERE LOWER(REPLACE(plaka, ' ', '')) = LOWER(REPLACE($1, ' ', ''))
         AND durum NOT IN ('TAMAMLANDI', 'IPTAL')
       LIMIT 1`,
      [netPlaka]
    );

    if (aktifKontrol.rows.length > 0) {
      res.status(400).json({
        basarili: false,
        mesaj: 'Üzerinizde henüz tamamlanmamış aktif bir sefer bulunmaktadır.',
      });
      return;
    }

    // 2. Önce yükün tarih aralığını kontrol et
    const yukKontrolRes = await sorgu(
      `SELECT id, durum,
              TO_CHAR(COALESCE(baslangic_tarihi, CURRENT_DATE), 'YYYY-MM-DD') AS baslangic_tarihi,
              TO_CHAR(COALESCE(bitis_tarihi, CURRENT_DATE + INTERVAL '3 days'), 'YYYY-MM-DD') AS bitis_tarihi
       FROM yuk_havuzu WHERE id = $1 LIMIT 1`,
      [yukId]
    );

    if (yukKontrolRes.rows.length === 0 || yukKontrolRes.rows[0].durum !== 'HAVUZDA') {
      res.status(409).json({
        basarili: false,
        mesaj: 'Bu yük az önce başka bir sürücü tarafından üstlenildi veya artık havuzda değil.',
      });
      return;
    }

    const secilenTarih = String(randevuTarihi).trim().slice(0, 10);
    const { baslangic_tarihi: minTarih, bitis_tarihi: maxTarih } = yukKontrolRes.rows[0];
    if (secilenTarih < minTarih || secilenTarih > maxTarih) {
      res.status(400).json({
        basarili: false,
        mesaj: `Bu yük yalnızca ${minTarih} – ${maxTarih} tarihleri arasında üstlenilebilir.`,
      });
      return;
    }

    // 3. Atomik olarak havuzdan yükü kilitle (iki sürücü aynı anda aynı yükü alamaz)
    const kilitRes = await sorgu(
      `UPDATE yuk_havuzu
       SET durum = 'ATANDI',
           atanan_tir_id = $1,
           atanan_plaka = $2,
           atanma_tarihi = NOW()
       WHERE id = $3 AND durum = 'HAVUZDA'
       RETURNING *`,
      [netTirId, netPlaka, yukId]
    );

    if (kilitRes.rows.length === 0) {
      res.status(409).json({
        basarili: false,
        mesaj: 'Bu yük az önce başka bir sürücü tarafından üstlenildi veya artık havuzda değil.',
      });
      return;
    }

    const yuk = kilitRes.rows[0];
    const benzersizEk = Math.random().toString(36).substring(2, 7).toUpperCase();
    const qrKod = `QR-${netPlaka.replace(/\s+/g, '')}-${benzersizEk}`;

    const yeniRandevuRes = await sorgu(
      `INSERT INTO randevular (
        tir_id, plaka, kalkis_sehri, varis_sehri, 
        randevu_tarihi, randevu_saati, sofor_ad_soyad, 
        sofor_telefon, qr_kod, durum, irsaliye_durumu,
        yuk_id, yuk_cinsi, tonaj_kg, palet_sayisi, navlun_tl
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'BEKLEMEDE', 'YOK', $10, $11, $12, $13, $14)
      RETURNING *`,
      [
        netTirId,
        netPlaka,
        yuk.kalkis_sehri,
        yuk.varis_sehri,
        randevuTarihi,
        randevuSaati,
        soforAdSoyad,
        soforTelefon,
        qrKod,
        yuk.id,
        yuk.yuk_cinsi,
        yuk.tonaj_kg,
        yuk.palet_sayisi,
        yuk.navlun_tl || 0,
      ]
    );

    const yeniRandevu = yeniRandevuRes.rows[0];
    await sorgu(`UPDATE yuk_havuzu SET randevu_id = $1 WHERE id = $2`, [yeniRandevu.id, yuk.id]);

    res.status(201).json({
      basarili: true,
      mesaj: `${yuk.musteri_adi} yükü (${yuk.kalkis_sehri} → ${yuk.varis_sehri}) üstlenildi! Kapı QR kodunuz oluşturuldu.`,
      randevu: yeniRandevu,
    });
  } catch (error: any) {
    console.error('Yük Üstlenme Hatası:', error);
    res.status(500).json({
      basarili: false,
      mesaj: 'Sunucu hatası: Yük üstlenilemedi.',
    });
  }
});

// POST /api/randevu/irsaliye-imzala/:id - Sürücünün Resmi Sevk İrsaliyesini e-İmza ile Onaylaması
randevuRouter.post('/irsaliye-imzala/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { imza } = req.body;

    if (!imza) {
      res.status(400).json({ basarili: false, mesaj: 'Dijital imza verisi gereklidir.' });
      return;
    }

    // Randevuyu kontrol et
    const randevuRes = await sorgu('SELECT * FROM randevular WHERE id = $1', [id]);
    if (randevuRes.rows.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'Randevu bulunamadı.' });
      return;
    }

    const randevu = randevuRes.rows[0];

    // İmzayı veritabanına kaydet ve tırı YOLDA durumuna geçir
    const guncelRes = await sorgu(
      `UPDATE randevular 
       SET sofor_imzasi = $1, 
           irsaliye_durumu = 'IMZALANDI', 
           durum = 'YOLDA', 
           cikis_zamani = NOW(), 
           cagri_durumu = 'SEVK_EDILDI'
       WHERE id = $2
       RETURNING *`,
      [imza, id]
    );

    const guncelRandevu = guncelRes.rows[0];

    if (guncelRandevu?.yuk_id) {
      await sorgu(`UPDATE yuk_havuzu SET durum = 'YOLDA' WHERE id = $1`, [guncelRandevu.yuk_id]);
    }

    // Sürücüye bildirim oluştur
    await sorgu(
      `INSERT INTO bildirimler (
        randevu_id, tir_id, plaka, baslik, mesaj, tip, operasyon_tipi
      ) VALUES ($1, $2, $3, $4, $5, 'SEVK_EDILDI', 'YUKLEME')`,
      [
        id,
        randevu.tir_id,
        randevu.plaka,
        `✓ İrsaliye Onaylandı • ${randevu.varis_sehri} İstikametine Yoldasınız`,
        `Sayın ${randevu.sofor_ad_soyad}, ${randevu.irsaliye_no || 'Resmi'} numaralı sevk irsaliyeniz e-imzanız ile başarıyla onaylandı. ${randevu.varis_sehri} varış terminali Kiosk'unda bu irsaliyenin karekodunu okutunuz. İyi yolculuklar!`,
      ]
    );

    res.json({
      basarili: true,
      mesaj: 'Sevk irsaliyesi başarıyla imzalandı ve yola çıkışınız onaylandı.',
      randevu: guncelRandevu,
    });
  } catch (error: any) {
    console.error('İrsaliye İmza Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'İrsaliye imzalama işlemi başarısız oldu.' });
  }
});

// POST /api/randevu/iptal/:id - Yalnızca kapıya girmemiş (BEKLEMEDE) seferi iptal eder ve yükü havuza döndürür
randevuRouter.post('/iptal/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const iptalRes = await sorgu(
      `UPDATE randevular SET durum = 'IPTAL' WHERE id = $1 AND durum = 'BEKLEMEDE' RETURNING yuk_id`,
      [id]
    );
    if (iptalRes.rows.length === 0) {
      res.status(400).json({
        basarili: false,
        mesaj: 'Sahaya girmiş, rampada veya yolda olan bir sefer sürücü tarafından iptal edilemez.',
      });
      return;
    }
    const yukId = iptalRes.rows[0]?.yuk_id;
    if (yukId) {
      await sorgu(
        `UPDATE yuk_havuzu
         SET durum = 'HAVUZDA', atanan_tir_id = NULL, atanan_plaka = NULL, randevu_id = NULL, atanma_tarihi = NULL
         WHERE id = $1`,
        [yukId]
      );
    }
    res.json({ basarili: true, mesaj: yukId ? 'Sefer iptal edildi, yük tekrar açık havuza aktarıldı.' : 'Randevu iptal edildi.' });
  } catch (error: any) {
    res.status(500).json({ basarili: false, mesaj: 'Randevu iptal edilemedi.' });
  }
});

const SURUCU_BILDIRIM_KOSULU = `(
  ($1::uuid IS NOT NULL AND tir_id = $1::uuid)
  OR ($2 <> '' AND LOWER(REPLACE(plaka, ' ', '')) = LOWER(REPLACE($2, ' ', '')))
)`;

function surucuBildirimParametreleri(tirId: unknown, plaka: unknown): { gecerliTirId: string | null; temizPlaka: string } {
  const hamTirId = typeof tirId === 'string' ? tirId.trim() : '';
  const gecerliTirId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(hamTirId) ? hamTirId : null;
  const temizPlaka = typeof plaka === 'string' ? plaka.trim() : '';
  return { gecerliTirId, temizPlaka };
}

const YONETICI_BILDIRIM_TIPLERI = ['YONETICI_DUYURU', 'YONETICI_ACIL', 'IHLAL_BILDIRIMI'];
const YONETICI_BILDIRIM_SQL = `COALESCE(tip, '') IN ('YONETICI_DUYURU', 'YONETICI_ACIL', 'IHLAL_BILDIRIMI')`;

function bildirimKanalKosulu(kanal: unknown): string {
  const k = typeof kanal === 'string' ? kanal.trim().toUpperCase() : '';
  if (k === 'YONETICI') return `AND ${YONETICI_BILDIRIM_SQL}`;
  if (k === 'OPERASYON') return `AND NOT (${YONETICI_BILDIRIM_SQL})`;
  return '';
}

// GET /api/randevu/bildirimler - Sürücünün Operasyon Bildirimleri + Yönetici Duyuru & İhlal Sicili
randevuRouter.get('/bildirimler', async (req: Request, res: Response): Promise<void> => {
  try {
    const { gecerliTirId, temizPlaka } = surucuBildirimParametreleri(req.query.tirId, req.query.plaka);

    if (!gecerliTirId && !temizPlaka) {
      res.status(400).json({ basarili: false, mesaj: 'tirId veya plaka gereklidir.' });
      return;
    }

    const [bildirimRes, ihlalRes] = await Promise.all([
      sorgu(
        `SELECT * FROM bildirimler 
         WHERE ${SURUCU_BILDIRIM_KOSULU}
         ORDER BY olusturulma_tarihi DESC 
         LIMIT 50`,
        [gecerliTirId, temizPlaka]
      ),
      temizPlaka
        ? sorgu(
            `SELECT id, plaka, ihlal_tipi, aciklama, tarih,
                    COALESCE(sehir, 'GENEL') AS sehir,
                    COALESCE(seviye, 'ORTA') AS seviye,
                    COALESCE(ceza_puani, 15) AS ceza_puani,
                    COALESCE(durum, 'ACIK') AS durum,
                    COALESCE(kaynak, 'SISTEM') AS kaynak,
                    cozum_notu, cozulme_tarihi,
                    itiraz_nedeni, itiraz_tarihi, itiraz_sonucu
             FROM ihlal_kayitlari
             WHERE LOWER(REPLACE(plaka, ' ', '')) = LOWER(REPLACE($1, ' ', ''))
             ORDER BY tarih DESC
             LIMIT 30`,
            [temizPlaka]
          )
        : Promise.resolve({ rows: [] as any[] }),
    ]);

    const tumBildirimler = bildirimRes.rows;
    const operasyonBildirimleri = tumBildirimler.filter((b) => !YONETICI_BILDIRIM_TIPLERI.includes(b.tip));
    const yoneticiMesajlari = tumBildirimler.filter((b) => YONETICI_BILDIRIM_TIPLERI.includes(b.tip));

    const acikCezaPuani = ihlalRes.rows.reduce(
      (toplam, i) => toplam + (['ACIK', 'ITIRAZ_EDILDI'].includes(i.durum) ? Number(i.ceza_puani || 0) : 0),
      0
    );

    res.json({
      basarili: true,
      bildirimler: operasyonBildirimleri,
      okunmamisSayisi: operasyonBildirimleri.filter((b) => !b.okundu).length,
      yoneticiMesajlari,
      okunmamisYoneticiSayisi: yoneticiMesajlari.filter((b) => !b.okundu).length,
      ihlaller: ihlalRes.rows,
      acikCezaPuani,
    });
  } catch (error: any) {
    console.error('Bildirim Sorgu Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Bildirimler alınamadı.' });
  }
});

// POST /api/randevu/bildirimler-hepsini-oku - Kanal Bazlı veya Tüm Bildirimleri Okundu Yap
randevuRouter.post('/bildirimler-hepsini-oku', async (req: Request, res: Response): Promise<void> => {
  try {
    const { gecerliTirId, temizPlaka } = surucuBildirimParametreleri(req.body?.tirId, req.body?.plaka);
    const kanalKosul = bildirimKanalKosulu(req.body?.kanal);

    if (!gecerliTirId && !temizPlaka) {
      res.status(400).json({ basarili: false, mesaj: 'tirId veya plaka gereklidir.' });
      return;
    }

    await sorgu(
      `UPDATE bildirimler 
       SET okundu = TRUE 
       WHERE ${SURUCU_BILDIRIM_KOSULU}
         AND COALESCE(okundu, FALSE) = FALSE
         ${kanalKosul}`,
      [gecerliTirId, temizPlaka]
    );

    res.json({ basarili: true });
  } catch (err: any) {
    console.error('Toplu bildirim okundu hatası:', err);
    res.status(500).json({ basarili: false, mesaj: 'Bildirimler okundu olarak işaretlenemedi.' });
  }
});

// DELETE /api/randevu/bildirim/:id - Tek Bildirimi Sil
randevuRouter.delete('/bildirim/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await sorgu(`DELETE FROM bildirimler WHERE id = $1`, [id]);
    res.json({ basarili: true });
  } catch (err: any) {
    console.error('Bildirim silme hatası:', err);
    res.status(500).json({ basarili: false, mesaj: 'Bildirim silinemedi.' });
  }
});

// DELETE /api/randevu/bildirimler - Okunanları veya Tüm Bildirimleri Kanal Bazlı Sil
randevuRouter.delete('/bildirimler', async (req: Request, res: Response): Promise<void> => {
  try {
    const { gecerliTirId, temizPlaka } = surucuBildirimParametreleri(req.query.tirId, req.query.plaka);
    const sadeceOkunanlar = req.query.sadeceOkunanlar === 'true';
    const kanalKosul = bildirimKanalKosulu(req.query.kanal);

    if (!gecerliTirId && !temizPlaka) {
      res.status(400).json({ basarili: false, mesaj: 'tirId veya plaka gereklidir.' });
      return;
    }

    const okunduFiltre = sadeceOkunanlar ? 'AND COALESCE(okundu, FALSE) = TRUE' : '';
    const sonuc = await sorgu(
      `DELETE FROM bildirimler 
       WHERE ${SURUCU_BILDIRIM_KOSULU} ${kanalKosul} ${okunduFiltre}`,
      [gecerliTirId, temizPlaka]
    );

    res.json({ basarili: true, silinenSayisi: sonuc.rowCount || 0 });
  } catch (err: any) {
    console.error('Toplu bildirim silme hatası:', err);
    res.status(500).json({ basarili: false, mesaj: 'Bildirimler temizlenemedi.' });
  }
});

// POST /api/randevu/rampa-yanas/:id - Sürücü "Rampaya Yanaşıyorum" Çağrı Teyidi
randevuRouter.post('/rampa-yanas/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const guncel = await sorgu(
      `UPDATE randevular SET cagri_durumu = 'YANASTI' WHERE id = $1 RETURNING *`,
      [id]
    );

    if (guncel.rows.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'Randevu bulunamadı.' });
      return;
    }

    res.json({
      basarili: true,
      mesaj: 'Rampaya yanaşma teyidiniz operatöre iletildi. İyi çalışmalar!',
      randevu: guncel.rows[0],
    });
  } catch (err: any) {
    console.error('Rampaya yanaşma hatası:', err);
    res.status(500).json({ basarili: false, mesaj: 'Rampaya yanaşma teyidi kaydedilemedi.' });
  }
});

// POST /api/randevu/konum-guncelle - Sürücü Cihaz/Tarayıcı GPS Konum Güncellemesi
randevuRouter.post('/konum-guncelle', async (req: Request, res: Response): Promise<void> => {
  try {
    const { randevuId, enlem, boylam } = req.body;
    const lat = Number(enlem);
    const lng = Number(boylam);

    if (!randevuId || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      res.status(400).json({ basarili: false, mesaj: 'Geçerli randevuId, enlem ve boylam gereklidir.' });
      return;
    }

    await sorgu(
      `UPDATE randevular 
       SET son_enlem = $1, son_boylam = $2, konum_guncelleme = NOW() 
       WHERE id = $3`,
      [lat, lng, randevuId]
    );

    res.json({ basarili: true });
  } catch (err: any) {
    console.error('GPS konum güncelleme hatası:', err);
    res.status(500).json({ basarili: false, mesaj: 'Konum güncellenemedi.' });
  }
});

// POST /api/randevu/ihlal-itiraz/:id - Sürücü İhlal Tutanağına İtiraz Gönderir
randevuRouter.post('/ihlal-itiraz/:id', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id || '').trim();
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      res.status(404).json({ basarili: false, mesaj: 'İhlal tutanağı bulunamadı.' });
      return;
    }

    const itirazNedeni = String(req.body?.itirazNedeni || '').trim();
    if (itirazNedeni.length < 10) {
      res.status(400).json({ basarili: false, mesaj: 'İtiraz gerekçesi en az 10 karakter olmalıdır.' });
      return;
    }
    if (itirazNedeni.length > 500) {
      res.status(400).json({ basarili: false, mesaj: 'İtiraz gerekçesi en fazla 500 karakter olabilir.' });
      return;
    }

    const surucuPlaka = String(req.kullanici?.plaka || req.body?.plaka || '').trim();
    if (!surucuPlaka) {
      res.status(403).json({ basarili: false, mesaj: 'Plaka doğrulaması yapılamadı.' });
      return;
    }

    const mevcutRes = await sorgu(
      `SELECT id, plaka, ihlal_tipi, COALESCE(durum, 'ACIK') AS durum, itiraz_sonucu
       FROM ihlal_kayitlari
       WHERE id = $1 AND LOWER(REPLACE(plaka, ' ', '')) = LOWER(REPLACE($2, ' ', ''))
       LIMIT 1`,
      [id, surucuPlaka]
    );

    if (mevcutRes.rows.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'Size ait böyle bir ihlal tutanağı bulunamadı.' });
      return;
    }

    const mevcut = mevcutRes.rows[0];
    if (mevcut.durum === 'ITIRAZ_EDILDI') {
      res.status(400).json({ basarili: false, mesaj: 'Bu tutanak için zaten aktif bir itirazınız incelenmektedir.' });
      return;
    }
    if (mevcut.itiraz_sonucu) {
      res.status(400).json({ basarili: false, mesaj: 'Bu tutanak için daha önce itiraz hakkı kullanılmış ve sonuçlanmıştır.' });
      return;
    }
    if (mevcut.durum !== 'ACIK') {
      res.status(400).json({ basarili: false, mesaj: 'Yalnızca açık durumdaki tutanaklara itiraz edilebilir.' });
      return;
    }

    const guncelRes = await sorgu(
      `UPDATE ihlal_kayitlari
       SET durum = 'ITIRAZ_EDILDI',
           itiraz_nedeni = $1,
           itiraz_tarihi = NOW(),
           itiraz_sonucu = 'BEKLEMEDE'
       WHERE id = $2
       RETURNING *`,
      [itirazNedeni, id]
    );

    res.json({
      basarili: true,
      mesaj: 'İtirazınız yönetici denetim masasına iletildi. Karar verildiğinde bildirim alacaksınız.',
      ihlal: guncelRes.rows[0],
    });
  } catch (err: any) {
    console.error('İhlal itiraz hatası:', err);
    res.status(500).json({ basarili: false, mesaj: 'İtiraz kaydı oluşturulamadı.' });
  }
});

