import { Router, Request, Response } from 'express';
import { sorgu } from '../veritabani';
import { kimlikDogrula, rolKontrol } from '../middleware/auth';
import { ihlalKaydet, kalkisGecikmeKontrolEt } from '../yardimcilar/ihlal';

export const kioskRouter = Router();

// Güvenlik Kalkanı: Sadece KIOSK, OPERATOR ve YONETICI yetkisine sahip kullanıcılar erişebilir
kioskRouter.use(kimlikDogrula);
kioskRouter.use(rolKontrol('KIOSK', 'OPERATOR', 'YONETICI'));

// Saha İçi Tampon Park Alanı Slotları (P-01'den P-10'a kadar 10 slot)
const PARK_SLOT_SAYISI = 10;
const PARK_SLOTLARI = Array.from({ length: PARK_SLOT_SAYISI }, (_, i) => `P-${String(i + 1).padStart(2, '0')}`);

// Şehir bazlı boş park yeri bulucu
async function musaitParkYeriBul(sehir: string): Promise<string | null> {
  const doluRes = await sorgu(
    `SELECT park_yeri FROM randevular 
     WHERE durum = 'SAHADA' 
       AND park_yeri IS NOT NULL 
       AND (kalkis_sehri = $1 OR varis_sehri = $1)`,
    [sehir]
  );
  const doluSet = new Set(doluRes.rows.map((r: any) => r.park_yeri));
  for (const slot of PARK_SLOTLARI) {
    if (!doluSet.has(slot)) {
      return slot;
    }
  }
  return null;
}

// GET /api/kiosk/arac-listesi?sehir=ISTANBUL
// Hem kalkış yapacakları hem de yolda yaklaşanları ayrı ayrı döner
kioskRouter.get('/arac-listesi', async (req: Request, res: Response): Promise<void> => {
  try {
    const { sehir } = req.query;

    if (!sehir) {
      res.status(400).json({ basarili: false, mesaj: 'Kiosk şehri belirtilmelidir.' });
      return;
    }

    const temizSehir = sehir.toString().trim().toUpperCase();

    // 1 & 2. Kalkış ve Yaklaşan araçları sevk irsaliyesi, park yeri ve QR detaylarıyla paralel olarak çek
    const [kalkisRes, yaklasanRes] = await Promise.all([
      sorgu(
        `SELECT id, tir_id, plaka, kalkis_sehri, varis_sehri, 
                randevu_tarihi, randevu_saati, sofor_ad_soyad, sofor_telefon, 
                durum, is_gecikme, gecikme_suresi, qr_kod, giris_turu,
                irsaliye_no, yuk_cinsi, tonaj_kg, palet_sayisi, muhur_no, sofor_imzasi, irsaliye_durumu, irsaliye_tarihi,
                park_yeri, park_giris_zamani
         FROM randevular 
         WHERE kalkis_sehri = $1 
           AND durum = 'BEKLEMEDE'
         ORDER BY olusturulma_tarihi ASC`,
        [temizSehir]
      ),
      sorgu(
        `SELECT id, tir_id, plaka, kalkis_sehri, varis_sehri, 
                randevu_tarihi, randevu_saati, sofor_ad_soyad, sofor_telefon, 
                durum, is_gecikme, gecikme_suresi, qr_kod, giris_turu,
                irsaliye_no, yuk_cinsi, tonaj_kg, palet_sayisi, muhur_no, sofor_imzasi, irsaliye_durumu, irsaliye_tarihi,
                park_yeri, park_giris_zamani
         FROM randevular 
         WHERE varis_sehri = $1 
           AND durum = 'YOLDA'
         ORDER BY cikis_zamani ASC NULLS LAST, olusturulma_tarihi ASC`,
        [temizSehir]
      )
    ]);

    res.json({
      basarili: true,
      kalkisYapacaklar: kalkisRes.rows,
      yaklasanAraclar: yaklasanRes.rows,
      toplamBekleyen: kalkisRes.rows.length + yaklasanRes.rows.length,
    });
  } catch (error: any) {
    console.error('Kiosk Araç Listesi Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Kiosk araç listesi alınamadı.' });
  }
});

// POST /api/kiosk/giris-kontrol
// Body: { plaka, kioskSehir }
kioskRouter.post('/giris-kontrol', async (req: Request, res: Response): Promise<void> => {
  try {
    const { plaka, kioskSehir } = req.body;

    if (!plaka || !kioskSehir) {
      res.status(400).json({
        basarili: false,
        durumTipi: 'HATA',
        mesaj: 'Plaka ve Kiosk şehri zorunludur.',
      });
      return;
    }

    const temizPlaka = plaka.toString().trim().toUpperCase();
    const temizKioskSehir = kioskSehir.toString().trim().toUpperCase();

    // 1. Plakaya ait açık randevuyu bul
    const randevuRes = await sorgu(
      `SELECT * FROM randevular 
       WHERE LOWER(REPLACE(plaka, ' ', '')) = LOWER(REPLACE($1, ' ', ''))
         AND durum IN ('BEKLEMEDE', 'SAHADA', 'OPERASYONDA', 'YUKLENDI_IMZA_BEKLIYOR', 'YOLDA')
       ORDER BY olusturulma_tarihi DESC 
       LIMIT 1`,
      [temizPlaka]
    );

    if (randevuRes.rows.length === 0) {
      res.status(404).json({
        basarili: false,
        durumTipi: 'HATA',
        mesaj: `Bu plaka adına (${temizPlaka}) aktif bir randevu bulunamadı!`,
      });
      return;
    }

    const randevu = randevuRes.rows[0];

    // Zaten sahada veya rampada kontrolü
    if (randevu.durum === 'SAHADA') {
      res.json({
        basarili: true,
        durumTipi: 'VAKTINDE',
        asama: randevu.kalkis_sehri === temizKioskSehir ? 'KALKIS' : 'VARIS',
        mesaj: `Bu araç (${temizPlaka}) zaten ${temizKioskSehir} sahasına giriş yapmıştır. Operatörün rampa ataması beklenmektedir.`,
        randevu,
      });
      return;
    }

    if (randevu.durum === 'OPERASYONDA') {
      res.json({
        basarili: true,
        durumTipi: 'VAKTINDE',
        asama: randevu.kalkis_sehri === temizKioskSehir ? 'KALKIS' : 'VARIS',
        mesaj: `Bu araç (${temizPlaka}) şu anda peron/rampa operasyonundadır.`,
        randevu,
      });
      return;
    }

    // 2. KONTROL 1: Tır Kalkış Yapacak Şehirde mi? (Yükleme İçin Saha Girişi)
    if (randevu.kalkis_sehri === temizKioskSehir && randevu.durum === 'BEKLEMEDE') {
      // Randevu zamanı tolerans kontrolü (30 dakika)
      const { isGecikme, gecikmeDakika } = await kalkisGecikmeKontrolEt(
        randevu,
        temizPlaka,
        temizKioskSehir,
        'KIOSK_KAPI'
      );

      // 1. Boş park yeri tahsisi kontrolü (Kapasite kuralı: 10 araç)
      const musaitPark = await musaitParkYeriBul(temizKioskSehir);
      if (!musaitPark) {
        res.status(400).json({
          basarili: false,
          durumTipi: 'SAHA_DOLU',
          sahaDolu: true,
          mesaj: `⚠️ Saha Park Kapasitesi Dolu (10/10)! ${temizKioskSehir} terminalindeki tüm tampon bekleme alanları meşguldür. Lütfen dış bekleme cebinde sıranızı bekleyiniz. Araç çıktığında otomatik çağrılacaksınız.`,
        });
        return;
      }

      // Tır kalkış terminalinde sahaya kabul edilir -> Durum SAHADA olur, park yeri tahsis edilir!
      // Operatör "Yüklenecek" olarak görür, rampaya atar ve yükleme bittikten sonra YOLDA yapar.
      const guncelRandevuRes = await sorgu(
        `UPDATE randevular 
         SET durum = 'SAHADA', 
             park_yeri = $1,
             park_giris_zamani = NOW(),
             kiosk_giris_saati = NOW(),
             is_gecikme = $2,
             gecikme_suresi = $3,
             giris_turu = COALESCE(giris_turu, 'NORMAL')
         WHERE id = $4
         RETURNING *`,
        [musaitPark, isGecikme, gecikmeDakika, randevu.id]
      );

      const guncelRandevu = guncelRandevuRes.rows[0];

      if (isGecikme) {
        res.json({
          basarili: true,
          durumTipi: 'GECIKMELI',
          asama: 'KALKIS',
          parkYeri: musaitPark,
          mesaj: `Giriş yapıldı fakat 30 dakikalık tolerans süresini aştığınız için 'Gecikme İhlali' (${gecikmeDakika} dk) kaydedildi. Lütfen ${musaitPark} nolu bekleme cebine park ediniz. Operatör yükleme rampası atayacaktır.`,
          randevu: guncelRandevu,
          gecikmeDakika,
        });
      } else {
        res.json({
          basarili: true,
          durumTipi: 'VAKTINDE',
          asama: 'KALKIS',
          parkYeri: musaitPark,
          mesaj: `Saha girişi onaylandı! ${temizPlaka} aracı ${musaitPark} nolu bekleme alanına yönlendirildi. Lütfen aracınızı ${musaitPark} cebine park edip operatör çağrısını bekleyin.`,
          randevu: guncelRandevu,
        });
      }
      return;
    }

    // KONTROL 1.B: Kalkış Şehrinde Yükleme Tamamlanmış ve Araç Çıkış Yapıyor
    if (randevu.kalkis_sehri === temizKioskSehir && randevu.durum === 'YOLDA') {
      res.json({
        basarili: true,
        durumTipi: 'VAKTINDE',
        asama: 'KALKIS',
        mesaj: `Çıkış Onaylandı! Yükleme operasyonu tamamlanmış olan ${temizPlaka} aracı ${temizKioskSehir} terminalinden ayrılıyor. Hedef: ${randevu.varis_sehri}. İyi yolculuklar!`,
        randevu,
      });
      return;
    }

    // 3. KONTROL 2: Tır Varış Yapacağı Şehirde mi? (Varış / Saha Giriş Onayı)
    if (randevu.varis_sehri === temizKioskSehir) {
      // Araç kalkış yapmadan varış yerine gelemez!
      if (randevu.durum === 'BEKLEMEDE') {
        await ihlalKaydet({
          randevuId: randevu.id,
          plaka: temizPlaka,
          ihlalTipi: 'Usulsüz Varış Kapısı Girişi',
          aciklama: `${randevu.kalkis_sehri} kalkışında yükleme yapmadan ${temizKioskSehir} varış terminaline giriş denemesi.`,
          sehir: temizKioskSehir,
          seviye: 'KRITIK',
          cezaPuani: 40,
          kaynak: 'KIOSK_KAPI',
        });
        res.status(400).json({
          basarili: false,
          durumTipi: 'HATA',
          mesaj: `Usulsüz Giriş: Bu araç henüz kalkış terminalinde (${randevu.kalkis_sehri}) yükleme yapıp yola çıkmadı! Önce ${randevu.kalkis_sehri} terminaline giriş yapmalıdır.`,
        });
        return;
      }

      // Boş park yeri tahsisi kontrolü (Kapasite kuralı: 10 araç)
      const musaitPark = await musaitParkYeriBul(temizKioskSehir);
      if (!musaitPark) {
        res.status(400).json({
          basarili: false,
          durumTipi: 'SAHA_DOLU',
          sahaDolu: true,
          mesaj: `⚠️ Saha Park Kapasitesi Dolu (10/10)! ${temizKioskSehir} terminalindeki tüm tampon bekleme alanları doludur. Lütfen dış bekleme cebinde bekleyiniz.`,
        });
        return;
      }

      // Tır yolda ve hedef şehir Kiosk'una vardı -> Durum SAHADA olur!
      const guncelRandevuRes = await sorgu(
        `UPDATE randevular 
         SET durum = 'SAHADA', 
             park_yeri = $1,
             park_giris_zamani = NOW(),
             kiosk_giris_saati = NOW(),
             giris_turu = COALESCE(giris_turu, 'NORMAL')
         WHERE id = $2
         RETURNING *`,
        [musaitPark, randevu.id]
      );

      res.json({
        basarili: true,
        durumTipi: 'VAKTINDE',
        asama: 'VARIS',
        parkYeri: musaitPark,
        mesaj: `Varış onaylandı! ${temizKioskSehir} terminal sahasında ${musaitPark} nolu bekleme cebi tahsis edildi. Lütfen park edip operatörün boşaltma rampası atamasını bekleyin.`,
        randevu: guncelRandevuRes.rows[0],
      });
      return;
    }

    // 4. KONTROL 3: Rota Dışı Şehir Girişi
    await ihlalKaydet({
      randevuId: randevu.id,
      plaka: temizPlaka,
      ihlalTipi: 'Yanlış Şehir / Yetkisiz Kapı Girişi',
      aciklama: `Araç rotası (${randevu.kalkis_sehri} -> ${randevu.varis_sehri}) dışında ${temizKioskSehir} terminal kapısına geldi.`,
      sehir: temizKioskSehir,
      seviye: 'KRITIK',
      cezaPuani: 40,
      kaynak: 'KIOSK_KAPI',
    });

    res.status(400).json({
      basarili: false,
      durumTipi: 'HATA',
      mesaj: `Yanlış Şehir! Bu aracın rotası (${randevu.kalkis_sehri} -> ${randevu.varis_sehri}) şeklindedir. ${temizKioskSehir} Kiosk yetkisi yoktur.`,
    });
  } catch (error: any) {
    console.error('Kiosk Giriş Kontrol Hatası:', error);
    res.status(500).json({
      basarili: false,
      durumTipi: 'HATA',
      mesaj: 'Sunucu hatası: Kiosk doğrulaması yapılamadı.',
    });
  }
});

// POST /api/kiosk/qr-oku - İnsansız Kapı Otomatik QR Kod Doğrulama
kioskRouter.post('/qr-oku', async (req: Request, res: Response): Promise<void> => {
  try {
    const { qrKod, kioskSehir } = req.body;

    if (!qrKod || !kioskSehir) {
      res.status(400).json({
        basarili: false,
        durumTipi: 'HATA',
        mesaj: 'QR Kod ve Kiosk Şehri zorunludur.',
      });
      return;
    }

    const temizKod = qrKod.toString().trim().toUpperCase();
    const temizKioskSehir = kioskSehir.toString().trim().toUpperCase();

    // 1. QR Kod ile veya Plaka ile açık randevuyu bul
    const randevuRes = await sorgu(
      `SELECT * FROM randevular 
       WHERE (UPPER(qr_kod) = $1 OR UPPER(REPLACE(plaka, ' ', '')) = UPPER(REPLACE($1, ' ', '')) OR id::text = $1)
         AND durum IN ('BEKLEMEDE', 'SAHADA', 'OPERASYONDA', 'YUKLENDI_IMZA_BEKLIYOR', 'YOLDA')
       ORDER BY olusturulma_tarihi DESC 
       LIMIT 1`,
      [temizKod]
    );

    if (randevuRes.rows.length === 0) {
      res.status(404).json({
        basarili: false,
        durumTipi: 'GECERSIZ_QR',
        mesaj: `⚠️ Tanımsız veya süresi dolmuş QR Kod! (${temizKod}) Lütfen güvenlik personeline başvurunuz.`,
      });
      return;
    }

    const randevu = randevuRes.rows[0];

    // Zaten sahada veya rampada kontrolü
    if (randevu.durum === 'SAHADA') {
      res.json({
        basarili: true,
        durumTipi: 'BILGI',
        mesaj: `ℹ️ ${randevu.plaka} aracı zaten ${temizKioskSehir} terminal sahasında bulunmaktadır. Operatörün rampa ataması bekleniyor.`,
        randevu,
        rampaYonlendirmesi: 'Lütfen saha bekleme peronunda operatörün yönlendirmesini bekleyin.',
      });
      return;
    }

    if (randevu.durum === 'OPERASYONDA') {
      res.json({
        basarili: true,
        durumTipi: 'BILGI',
        mesaj: `ℹ️ ${randevu.plaka} aracı şu anda rampa operasyonundadır.`,
        randevu,
      });
      return;
    }

    // 2. Şehir ve Kapı Doğrulaması
    // Durum A: Kalkış Yapacak Şehirde (Yük Alma / Boş Giriş - BEKLEMEDE -> SAHADA)
    if (randevu.kalkis_sehri === temizKioskSehir && randevu.durum === 'BEKLEMEDE') {
      const { isGecikme, gecikmeDakika } = await kalkisGecikmeKontrolEt(
        randevu,
        randevu.plaka,
        temizKioskSehir,
        'QR_KAPI'
      );

      const musaitPark = await musaitParkYeriBul(temizKioskSehir);
      if (!musaitPark) {
        res.status(400).json({
          basarili: false,
          durumTipi: 'SAHA_DOLU',
          sahaDolu: true,
          mesaj: `⚠️ Saha Park Kapasitesi Dolu (10/10)! ${temizKioskSehir} terminalindeki tüm bekleme peronları meşguldür. Lütfen dış güvenlik cebinde bekleyiniz.`,
        });
        return;
      }

      const guncelle = await sorgu(
        `UPDATE randevular 
         SET durum = 'SAHADA', 
             park_yeri = $1,
             park_giris_zamani = NOW(),
             kiosk_giris_saati = NOW(), 
             is_gecikme = $2,
             gecikme_suresi = $3,
             giris_turu = 'QR_OTOMATIK' 
         WHERE id = $4 
         RETURNING *`,
        [musaitPark, isGecikme, gecikmeDakika, randevu.id]
      );

      res.json({
        basarili: true,
        durumTipi: 'KALKIS_KABUL_EDILDI',
        parkYeri: musaitPark,
        mesaj: `✓ Randevu Doğrulandı! ${randevu.plaka} tırı yükleme operasyonu için kabul edildi. Tahsis Edilen Park Yeri: ${musaitPark}. Otomatik bariyer açılıyor.`,
        randevu: guncelle.rows[0],
        hedefTerminal: randevu.varis_sehri,
        rampaYonlendirmesi: `${musaitPark} nolu Saha Park Alanına Geçiniz. Operatör yükleme rampası atayacaktır.`,
        guvenlikYonergesi: 'Saha içi hız sınırı 20 km/s. Yükleme öncesi araç takozunu takınız ve reflektörlü yelek giyiniz.',
      });
      return;
    }

    // Durum B: Kalkış Terminalinden Çıkış (Yükleme Tamamlandı - İrsaliye ve e-İmza Kontrolü)
    if (randevu.kalkis_sehri === temizKioskSehir && (randevu.durum === 'YOLDA' || randevu.durum === 'YUKLENDI_IMZA_BEKLIYOR')) {
      if (randevu.irsaliye_durumu !== 'IMZALANDI') {
        await ihlalKaydet({
          randevuId: randevu.id,
          plaka: randevu.plaka,
          ihlalTipi: 'İmzasız İrsaliye Çıkış Girişimi',
          aciklama: `${randevu.irsaliye_no || 'Sevk irsaliyesi'} e-imzalanmadan ${temizKioskSehir} çıkış bariyerinde QR okutuldu.`,
          sehir: temizKioskSehir,
          seviye: 'KRITIK',
          cezaPuani: 35,
          kaynak: 'QR_KAPI',
        });
        res.status(400).json({
          basarili: false,
          durumTipi: 'IMZA_BEKLENIYOR',
          randevu,
          mesaj: `⚠️ İrsaliye İmza Bekliyor: ${randevu.plaka} tırının sevk irsaliyesi (${randevu.irsaliye_no || 'Belge'}) sürücü tarafından henüz e-imza ile onaylanmamıştır. Lütfen cep telefonunuzdan onaylayınız.`,
        });
        return;
      }

      res.json({
        basarili: true,
        durumTipi: 'CIKIS_ONAYLANDI',
        mesaj: `✓ Çıkış Onaylandı! İmzalı Resmi Sevk İrsaliyesi (${randevu.irsaliye_no}) ile ${randevu.plaka} aracı ${temizKioskSehir} terminalinden ayrılıyor. Otomatik bariyer açılıyor.`,
        randevu,
        hedefTerminal: randevu.varis_sehri,
        rampaYonlendirmesi: `${randevu.varis_sehri} istikametine güvenli sürüşler dileriz.`,
        guvenlikYonergesi: 'Otoyol hız kurallarına ve takograf sınırlarına riayet ediniz. İyi yolculuklar!',
      });
      return;
    }

    // Durum C: Varış Yapılacak Şehirde (Yüklü Araç Girişi - Sevk İrsaliyesi Doğrulanarak Kabul Edilir)
    if (randevu.varis_sehri === temizKioskSehir && randevu.durum === 'YOLDA') {
      if (randevu.irsaliye_durumu !== 'IMZALANDI') {
        await ihlalKaydet({
          randevuId: randevu.id,
          plaka: randevu.plaka,
          ihlalTipi: 'İmzasız İrsaliye Varış Girişimi',
          aciklama: `İmzasız sevk belgesiyle ${temizKioskSehir} varış terminaline giriş denemesi.`,
          sehir: temizKioskSehir,
          seviye: 'KRITIK',
          cezaPuani: 35,
          kaynak: 'QR_KAPI',
        });
        res.status(400).json({
          basarili: false,
          durumTipi: 'IRSALIYE_IMZASIZ',
          randevu,
          mesaj: `⚠️ Sevk İrsaliyesi İmzasız: ${randevu.plaka} tırının kalkış limanından sevk belgesi e-imza ile onaylanmamış! Lütfen gişe personeline başvurunuz.`,
        });
        return;
      }

      const musaitPark = await musaitParkYeriBul(temizKioskSehir);
      if (!musaitPark) {
        res.status(400).json({
          basarili: false,
          durumTipi: 'SAHA_DOLU',
          sahaDolu: true,
          mesaj: `⚠️ Saha Park Kapasitesi Dolu (10/10)! ${temizKioskSehir} terminalindeki tüm tampon bekleme alanları meşguldür. Lütfen dış bekleme cebinde bekleyiniz.`,
        });
        return;
      }

      const guncelle = await sorgu(
        `UPDATE randevular 
         SET durum = 'SAHADA', 
             park_yeri = $1,
             park_giris_zamani = NOW(),
             kiosk_giris_saati = NOW(), 
             giris_turu = 'QR_OTOMATIK' 
         WHERE id = $2 
         RETURNING *`,
        [musaitPark, randevu.id]
      );

      const irsaliyeMetni = randevu.irsaliye_no ? `[${randevu.irsaliye_no}]` : '';
      const yukMetni = randevu.tonaj_kg ? `${randevu.tonaj_kg} kg ${randevu.yuk_cinsi || 'Ticari Yük'}` : (randevu.yuk_cinsi || 'Ticari Emtia');

      res.json({
        basarili: true,
        durumTipi: 'VARIS_KABUL_EDILDI',
        parkYeri: musaitPark,
        mesaj: `✓ ${randevu.kalkis_sehri} Çıkışlı Sevk İrsaliyesi ${irsaliyeMetni} Doğrulandı! Yük: ${yukMetni} (Mühür: ${randevu.muhur_no || 'Tam'}) • Sürücü e-İmza Onaylı. Tahsis Edilen Park Yeri: ${musaitPark}. Otomatik bariyer açılıyor.`,
        randevu: guncelle.rows[0],
        hedefTerminal: randevu.varis_sehri,
        rampaYonlendirmesi: `${musaitPark} nolu Saha Park Alanına Geçiniz. Operatör boşaltma rampası atayacaktır.`,
        guvenlikYonergesi: 'Saha içi hız sınırı 20 km/s. Baret ve reflektörlü yelek takılması zorunludur.',
      });
      return;
    }

    // Hatalı Kapı / Yanlış Şehir
    await ihlalKaydet({
      randevuId: randevu.id,
      plaka: randevu.plaka,
      ihlalTipi: 'Yanlış Şehir / Yetkisiz Kapı Girişi',
      aciklama: `Araç rotası (${randevu.kalkis_sehri} -> ${randevu.varis_sehri}) dışında ${temizKioskSehir} QR kapısında okutuldu.`,
      sehir: temizKioskSehir,
      seviye: 'KRITIK',
      cezaPuani: 40,
      kaynak: 'QR_KAPI',
    });

    res.status(400).json({
      basarili: false,
      durumTipi: 'YANLIS_SEHIR',
      mesaj: `⚠️ Hatalı Kapı! Bu tırın rotası (${randevu.kalkis_sehri} -> ${randevu.varis_sehri}) şeklindedir. Şu anki terminal: ${temizKioskSehir}`,
    });
  } catch (error: any) {
    console.error('Kiosk QR Okuma Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'QR okuma işlemi sırasında sunucu hatası oluştu.' });
  }
});
