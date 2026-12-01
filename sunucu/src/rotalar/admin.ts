import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { sorgu } from '../veritabani';
import { kimlikDogrula, rolKontrol, YetkiliRequest } from '../middleware/auth';
import {
  SEHIR_MERKEZLERI,
  OTOYOL_ROTALARI,
  aracGpsTelemetriHesapla,
  sonrakiSimulasyonKoordinati,
} from '../yardimcilar/guzergah';

export const adminRouter = Router();

// Tüm yönetici rotalarını koru: Sadece YONETICI erişebilir
adminRouter.use(kimlikDogrula);
adminRouter.use(rolKontrol('YONETICI'));

/**
 * GET /api/admin/suruculer
 * Sürücüleri ve onay durumlarını listeler
 */
adminRouter.get('/suruculer', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const [bekleyenRes, onayliRes, redRes] = await Promise.all([
      sorgu(
        `SELECT id, kullanici_adi, plaka, sehir, rol, onay_durumu, olusturulma_tarihi 
         FROM kullanicilar 
         WHERE rol = 'SURUCU' AND onay_durumu = 'BEKLEMEDE' 
         ORDER BY olusturulma_tarihi DESC`
      ),
      sorgu(
        `SELECT id, kullanici_adi, plaka, sehir, rol, onay_durumu, olusturulma_tarihi 
         FROM kullanicilar 
         WHERE rol = 'SURUCU' AND onay_durumu = 'ONAYLANDI' 
         ORDER BY olusturulma_tarihi DESC 
         LIMIT 50`
      ),
      sorgu(
        `SELECT id, kullanici_adi, plaka, sehir, rol, onay_durumu, olusturulma_tarihi 
         FROM kullanicilar 
         WHERE rol = 'SURUCU' AND onay_durumu = 'REDDEDILDI' 
         ORDER BY olusturulma_tarihi DESC 
         LIMIT 20`
      ),
    ]);

    res.json({
      basarili: true,
      istatistik: {
        bekleyenSayisi: bekleyenRes.rows.length,
        onayliSayisi: onayliRes.rows.length,
        redSayisi: redRes.rows.length,
      },
      bekleyenler: bekleyenRes.rows,
      onaylananlar: onayliRes.rows,
      reddedilenler: redRes.rows,
    });
  } catch (error: any) {
    console.error('Yönetici Sürücü Listesi Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Sürücü listesi alınamadı.' });
  }
});

/**
 * POST /api/admin/surucu-onayla/:id
 * Sürücü başvurusunu onaylar
 */
adminRouter.post('/surucu-onayla/:id', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const sonuc = await sorgu(
      `UPDATE kullanicilar 
       SET onay_durumu = 'ONAYLANDI' 
       WHERE id = $1 AND rol = 'SURUCU' 
       RETURNING id, kullanici_adi, plaka, onay_durumu`,
      [id]
    );

    if (sonuc.rows.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'Onaylanacak sürücü bulunamadı.' });
      return;
    }

    res.json({
      basarili: true,
      mesaj: `${sonuc.rows[0].plaka || sonuc.rows[0].kullanici_adi} tırının kaydı başarıyla onaylandı. Artık sisteme giriş yapabilir.`,
      kullanici: sonuc.rows[0],
    });
  } catch (error: any) {
    console.error('Sürücü Onay Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Sürücü onaylanamadı.' });
  }
});

/**
 * POST /api/admin/surucu-reddet/:id
 * Sürücü başvurusunu reddeder
 */
adminRouter.post('/surucu-reddet/:id', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const sonuc = await sorgu(
      `UPDATE kullanicilar 
       SET onay_durumu = 'REDDEDILDI' 
       WHERE id = $1 AND rol = 'SURUCU' 
       RETURNING id, kullanici_adi, plaka, onay_durumu`,
      [id]
    );

    if (sonuc.rows.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'Reddedilecek sürücü bulunamadı.' });
      return;
    }

    res.json({
      basarili: true,
      mesaj: `${sonuc.rows[0].plaka || sonuc.rows[0].kullanici_adi} tırının başvurusu reddedildi.`,
      kullanici: sonuc.rows[0],
    });
  } catch (error: any) {
    console.error('Sürücü Red Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Sürücü reddedilemedi.' });
  }
});

/**
 * DELETE /api/admin/surucu-sil/:id
 * Sürücüyü sistemden tamamen siler
 */
adminRouter.delete('/surucu-sil/:id', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const sonuc = await sorgu(
      `DELETE FROM kullanicilar 
       WHERE id = $1 AND rol = 'SURUCU' 
       RETURNING id, kullanici_adi, plaka`,
      [id]
    );

    if (sonuc.rows.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'Silinecek sürücü bulunamadı.' });
      return;
    }

    res.json({
      basarili: true,
      mesaj: 'Sürücü kaydı sistemden silindi.',
    });
  } catch (error: any) {
    console.error('Sürücü Silme Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Sürücü silinemedi.' });
  }
});

// ================= MODÜL 1: YÖNETİCİ KONTROL KULESİ & GPS HARİTA =================

/**
 * GET /api/admin/kontrol-kulesi
 * 3 terminalin canlı özeti, darboğaz alarmları ve GPS harita verisi
 */
adminRouter.get('/kontrol-kulesi', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const [rampalarRes, aktifRandevularRes, bekleyenSurucuRes, ihlalRes, acikIhlalSayiRes] = await Promise.all([
      sorgu(
        `SELECT r.id, r.ad, r.numara, r.sehir, r.durum, r.operasyon_tipi, r.islem_baslangic,
                rnd.plaka, rnd.sofor_ad_soyad
         FROM rampalar r
         LEFT JOIN randevular rnd ON r.su_anki_randevu_id = rnd.id
         ORDER BY r.sehir ASC, r.numara ASC`
      ),
      sorgu(
        `SELECT id, tir_id, plaka, kalkis_sehri, varis_sehri, randevu_tarihi, randevu_saati,
                sofor_ad_soyad, sofor_telefon, durum, is_gecikme, gecikme_suresi,
                kiosk_giris_saati, cikis_zamani, olusturulma_tarihi,
                atanan_rampa_adi, rampa_cagri_zamani, cagri_durumu,
                irsaliye_no, yuk_cinsi, tonaj_kg, palet_sayisi, irsaliye_durumu, irsaliye_tarihi,
                park_yeri, park_giris_zamani, son_enlem, son_boylam, konum_guncelleme
         FROM randevular
         WHERE durum IN ('BEKLEMEDE', 'SAHADA', 'OPERASYONDA', 'YUKLENDI_IMZA_BEKLIYOR', 'YOLDA')
         ORDER BY olusturulma_tarihi DESC`
      ),
      sorgu(`SELECT COUNT(*)::int AS sayi FROM kullanicilar WHERE rol = 'SURUCU' AND onay_durumu = 'BEKLEMEDE'`),
      sorgu(
        `SELECT id, plaka, ihlal_tipi, aciklama, tarih,
                COALESCE(sehir, 'GENEL') AS sehir,
                COALESCE(seviye, 'ORTA') AS seviye,
                COALESCE(ceza_puani, 15) AS ceza_puani,
                COALESCE(durum, 'ACIK') AS durum
         FROM ihlal_kayitlari
         WHERE COALESCE(durum, 'ACIK') = 'ACIK'
         ORDER BY tarih DESC
         LIMIT 5`
      ),
      sorgu(`SELECT COUNT(*)::int AS sayi FROM ihlal_kayitlari WHERE COALESCE(durum, 'ACIK') = 'ACIK'`),
    ]);

    const aktifler = aktifRandevularRes.rows;
    const rampalar = rampalarRes.rows;
    const simdiMs = Date.now();

    // 1. Terminallerin canlı özetleri
    const terminaller = Object.entries(SEHIR_MERKEZLERI).map(([kod, bilgi]) => {
      const sehirRampalari = rampalar.filter((r) => r.sehir === kod);
      const doluRampa = sehirRampalari.filter((r) => r.durum === 'DOLU').length;
      const bakimRampa = sehirRampalari.filter((r) => r.durum === 'BAKIMDA').length;
      const toplamAktifRampa = Math.max(1, sehirRampalari.length - bakimRampa);
      const parkDolu = aktifler.filter(
        (a) => a.durum === 'SAHADA' && a.park_yeri && (a.varis_sehri === kod || a.kalkis_sehri === kod)
      ).length;
      const gelenYolda = aktifler.filter((a) => a.durum === 'YOLDA' && a.varis_sehri === kod).length;
      const bekleyenRandevu = aktifler.filter((a) => a.durum === 'BEKLEMEDE' && a.kalkis_sehri === kod).length;
      const dolulukOrani = Math.round((doluRampa / toplamAktifRampa) * 100);

      return {
        sehir: kod,
        ad: bilgi.ad,
        kod: bilgi.kod,
        enlem: bilgi.enlem,
        boylam: bilgi.boylam,
        toplamRampa: sehirRampalari.length || 8,
        doluRampa,
        bakimRampa,
        musaitRampa: Math.max(0, toplamAktifRampa - doluRampa),
        parkDolu,
        parkKapasite: 10,
        gelenYolda,
        bekleyenRandevu,
        dolulukOrani,
      };
    });

    // 2. Yoldaki araçlar + gerçek otoyol GPS telemetrisi
    const yoldakiAraclar = aktifler
      .filter((a) => a.durum === 'YOLDA')
      .map((arac) => {
        const gps = aracGpsTelemetriHesapla(arac);
        return {
          id: arac.id,
          plaka: arac.plaka,
          soforAdSoyad: arac.sofor_ad_soyad,
          soforTelefon: arac.sofor_telefon,
          kalkisSehri: arac.kalkis_sehri,
          varisSehri: arac.varis_sehri,
          cikisZamani: arac.cikis_zamani || arac.irsaliye_tarihi,
          yukCinsi: arac.yuk_cinsi,
          tonajKg: arac.tonaj_kg ? Number(arac.tonaj_kg) : null,
          paletSayisi: arac.palet_sayisi,
          irsaliyeNo: arac.irsaliye_no,
          isGecikme: !!arac.is_gecikme,
          ...gps,
        };
      });

    // 3. Darboğaz & İstisna Radarı
    const darbogazUyarilari: Array<{
      id: string;
      seviye: 'KRITIK' | 'UYARI' | 'BILGI';
      kategori: string;
      baslik: string;
      aciklama: string;
      sehir?: string;
      plaka?: string;
    }> = [];

    const bekleyenSurucu = bekleyenSurucuRes.rows[0]?.sayi || 0;
    if (bekleyenSurucu > 0) {
      darbogazUyarilari.push({
        id: 'bekleyen-onay',
        seviye: 'UYARI',
        kategori: 'ONAY',
        baslik: `${bekleyenSurucu} Sürücü Kaydı Onay Bekliyor`,
        aciklama: 'Filo Onay Masası sekmesinden inceleyip sisteme kabul edebilirsiniz.',
      });
    }

    for (const t of terminaller) {
      if (t.parkDolu >= 8 || t.dolulukOrani >= 75) {
        darbogazUyarilari.push({
          id: `yogunluk-${t.sehir}`,
          seviye: t.parkDolu >= 10 || t.dolulukOrani >= 90 ? 'KRITIK' : 'UYARI',
          kategori: 'KAPASITE',
          baslik: `${t.ad} Yoğunluk Sınırında`,
          aciklama: `Rampa doluluğu %${t.dolulukOrani} (${t.doluRampa}/${t.toplamRampa}), Tampon Park ${t.parkDolu}/10 dolu.`,
          sehir: t.sehir,
        });
      }
    }

    for (const a of aktifler) {
      if (a.durum === 'SAHADA' && a.park_giris_zamani) {
        const parkDk = Math.round((simdiMs - new Date(a.park_giris_zamani).getTime()) / 60000);
        if (parkDk >= 45) {
          darbogazUyarilari.push({
            id: `park-sla-${a.id}`,
            seviye: parkDk >= 90 ? 'KRITIK' : 'UYARI',
            kategori: 'BEKLEME_SLA',
            baslik: `${a.plaka} Parkta ${parkDk} dk Bekliyor`,
            aciklama: `${a.park_yeri || 'Saha'} alanında SLA eşiği (45 dk) aşıldı.`,
            plaka: a.plaka,
          });
        }
      }
      if (a.durum === 'OPERASYONDA' && a.rampa_cagri_zamani) {
        const rampaDk = Math.round((simdiMs - new Date(a.rampa_cagri_zamani).getTime()) / 60000);
        if (rampaDk >= 60) {
          darbogazUyarilari.push({
            id: `rampa-sla-${a.id}`,
            seviye: rampaDk >= 120 ? 'KRITIK' : 'UYARI',
            kategori: 'RAMPA_SLA',
            baslik: `${a.plaka} Rampada ${rampaDk} dk İşlemde`,
            aciklama: `${a.atanan_rampa_adi || 'Rampa'} operasyon süresi 60 dakikayı geçti.`,
            plaka: a.plaka,
          });
        }
      }
      if (a.irsaliye_durumu === 'IMZA_BEKLIYOR') {
        darbogazUyarilari.push({
          id: `imza-${a.id}`,
          seviye: 'BILGI',
          kategori: 'IRSALIYE',
          baslik: `${a.plaka} e-İmza Bekliyor`,
          aciklama: `${a.irsaliye_no || 'Sevk irsaliyesi'} kesildi, sürücü onayı bekleniyor.`,
          plaka: a.plaka,
        });
      }
    }

    // 4. Harita için yüksek çözünürlüklü gerçek OSRM otoyol koridor hatları
    const koridorlar = Object.entries(OTOYOL_ROTALARI).map(([anahtar, k]) => ({
      anahtar,
      hatAdi: k.hatAdi,
      mesafeKm: k.mesafeKm,
      sureDk: k.sureDk,
      noktalar: k.noktalar,
    }));

    res.json({
      basarili: true,
      ozet: {
        yoldaSayisi: yoldakiAraclar.length,
        sahadaSayisi: aktifler.filter((a) => a.durum === 'SAHADA').length,
        rampadaSayisi: aktifler.filter((a) => a.durum === 'OPERASYONDA').length,
        bekleyenRandevuSayisi: aktifler.filter((a) => a.durum === 'BEKLEMEDE').length,
        bekleyenSurucuSayisi: bekleyenSurucu,
        acikIhlalSayisi: acikIhlalSayiRes.rows[0]?.sayi || 0,
      },
      terminaller,
      yoldakiAraclar,
      sahadakiVeRampadakiAraclar: aktifler.filter((a) => a.durum === 'SAHADA' || a.durum === 'OPERASYONDA'),
      koridorlar,
      darbogazUyarilari,
      sonIhlaller: ihlalRes.rows,
      guncellemeZamani: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Kontrol Kulesi Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Kontrol kulesi verileri alınamadı.' });
  }
});

/**
 * POST /api/admin/gps-simulasyon
 * Yoldaki araçları gerçek OSRM otoyol geometrisi boyunca ilerleterek
 * veritabanına (son_enlem, son_boylam, konum_guncelleme) canlı GPS koordinatı yazar.
 */
adminRouter.post('/gps-simulasyon', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const islem = String(req.body?.islem || 'ILERLET').trim().toUpperCase();
    const hizCarpani = Math.min(180, Math.max(10, Number(req.body?.hizCarpani) || 60));
    const sifirla = islem === 'SIFIRLA';
    const ilerlemeArtis = sifirla ? 0 : Math.min(0.06, Math.max(0.006, (hizCarpani * 3) / (300 * 60)));

    const yoldakilerRes = await sorgu(
      `SELECT id, kalkis_sehri, varis_sehri, cikis_zamani, irsaliye_tarihi, olusturulma_tarihi,
              son_enlem, son_boylam, konum_guncelleme
       FROM randevular
       WHERE durum = 'YOLDA'`
    );

    if (yoldakilerRes.rows.length === 0) {
      res.json({ basarili: true, guncellenenSayisi: 0, mesaj: 'Şu anda yolda olan araç bulunmuyor.' });
      return;
    }

    const ids: string[] = [];
    const latlar: number[] = [];
    const lnglar: number[] = [];

    for (const arac of yoldakilerRes.rows) {
      const yeni = sonrakiSimulasyonKoordinati(arac, ilerlemeArtis, sifirla);
      ids.push(arac.id);
      latlar.push(yeni.enlem);
      lnglar.push(yeni.boylam);
    }

    await sorgu(
      `UPDATE randevular AS r
       SET son_enlem = v.lat,
           son_boylam = v.lng,
           konum_guncelleme = NOW()
       FROM (
         SELECT UNNEST($1::uuid[]) AS id,
                UNNEST($2::double precision[]) AS lat,
                UNNEST($3::double precision[]) AS lng
       ) AS v
       WHERE r.id = v.id`,
      [ids, latlar, lnglar]
    );

    res.json({
      basarili: true,
      guncellenenSayisi: ids.length,
      mesaj: sifirla
        ? `${ids.length} aracın GPS konumu başlangıç noktasına sıfırlandı.`
        : `${ids.length} aracın canlı GPS konumu otoyol üzerinde güncellendi.`,
    });
  } catch (error: any) {
    console.error('GPS Simülasyon Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'GPS simülasyon konumu güncellenemedi.' });
  }
});

// ================= MODÜL 2: SEFERLER & DİJİTAL e-İRSALİYE ARŞİVİ =================

function uuidGecerliMi(val: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
}

function sehirNormalizeEt(val: string): string {
  return val
    .trim()
    .replace(/[İi]/g, 'I')
    .replace(/[ıI]/g, 'I')
    .replace(/[Şş]/g, 'S')
    .replace(/[Ğğ]/g, 'G')
    .replace(/[Üü]/g, 'U')
    .replace(/[Öö]/g, 'O')
    .replace(/[Çç]/g, 'C')
    .toUpperCase();
}

function sureSaniyeHesapla(baslangic?: string | Date | null, bitis?: string | Date | null): number | null {
  if (!baslangic || !bitis) return null;
  const farkMs = new Date(bitis).getTime() - new Date(baslangic).getTime();
  if (!Number.isFinite(farkMs) || farkMs < 0) return null;
  return Math.round(farkMs / 1000);
}

/**
 * GET /api/admin/seferler
 * Tüm şehirlerdeki aktif ve geçmiş seferleri filtreli listeler
 */
adminRouter.get('/seferler', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const { durum = 'TUMU', sehir = 'TUMU', donem = 'tumu', arama = '' } = req.query;

    const kosullar: string[] = [];
    const params: any[] = [];

    const temizDurum = durum.toString().trim().toUpperCase();
    if (temizDurum === 'AKTIF') {
      kosullar.push(`durum IN ('BEKLEMEDE', 'SAHADA', 'OPERASYONDA', 'YUKLENDI_IMZA_BEKLIYOR', 'YOLDA')`);
    } else if (temizDurum && temizDurum !== 'TUMU') {
      params.push(temizDurum);
      kosullar.push(`durum = $${params.length}`);
    }

    const temizSehir = sehirNormalizeEt(sehir.toString());
    if (temizSehir && temizSehir !== 'TUMU') {
      params.push(temizSehir);
      kosullar.push(
        `(UPPER(TRANSLATE(COALESCE(kalkis_sehri, ''), 'İıŞşĞğÜüÖöÇç', 'IISSGGUUOOCC')) = $${params.length}
          OR UPPER(TRANSLATE(COALESCE(varis_sehri, ''), 'İıŞşĞğÜüÖöÇç', 'IISSGGUUOOCC')) = $${params.length})`
      );
    }

    const temizDonem = donem.toString().trim().toLowerCase();
    if (temizDonem === 'bugun') {
      kosullar.push(`olusturulma_tarihi >= CURRENT_DATE`);
    } else if (temizDonem === '7gun') {
      kosullar.push(`olusturulma_tarihi >= NOW() - INTERVAL '7 days'`);
    } else if (temizDonem === '30gun') {
      kosullar.push(`olusturulma_tarihi >= NOW() - INTERVAL '30 days'`);
    }

    const temizArama = arama.toString().trim();
    if (temizArama) {
      params.push(`%${temizArama}%`);
      const pIdx = params.length;
      kosullar.push(`(
        plaka ILIKE $${pIdx}
        OR sofor_ad_soyad ILIKE $${pIdx}
        OR COALESCE(irsaliye_no, '') ILIKE $${pIdx}
        OR COALESCE(qr_kod, '') ILIKE $${pIdx}
        OR COALESCE(muhur_no, '') ILIKE $${pIdx}
      )`);
    }

    const whereSql = kosullar.length > 0 ? `WHERE ${kosullar.join(' AND ')}` : '';

    const sonuc = await sorgu(
      `SELECT id, tir_id, plaka, kalkis_sehri, varis_sehri, randevu_tarihi, randevu_saati,
              sofor_ad_soyad, sofor_telefon, durum, is_gecikme, gecikme_suresi,
              kiosk_giris_saati, cikis_zamani, islem_bitis_zamani, olusturulma_tarihi,
              qr_kod, giris_turu, atanan_rampa_adi, rampa_cagri_zamani, cagri_durumu,
              irsaliye_no, yuk_cinsi, tonaj_kg, palet_sayisi, muhur_no,
              irsaliye_tarihi, irsaliye_durumu, park_yeri, park_giris_zamani,
              (sofor_imzasi IS NOT NULL) AS imza_mevcut
       FROM randevular
       ${whereSql}
       ORDER BY olusturulma_tarihi DESC
       LIMIT 150`,
      params
    );

    const seferler = sonuc.rows.map((r) => {
      const parkSuresiSn = sureSaniyeHesapla(r.park_giris_zamani, r.rampa_cagri_zamani);
      const rampaBitis = r.islem_bitis_zamani || (r.durum === 'YOLDA' ? r.cikis_zamani : null);
      const rampaSuresiSn = sureSaniyeHesapla(r.rampa_cagri_zamani, rampaBitis);
      const toplamSahaSuresiSn = sureSaniyeHesapla(r.kiosk_giris_saati, r.islem_bitis_zamani || r.cikis_zamani);

      return {
        ...r,
        tonaj_kg: r.tonaj_kg != null ? Number(r.tonaj_kg) : null,
        parkSuresiSn,
        rampaSuresiSn,
        toplamSahaSuresiSn,
      };
    });

    const ozet = {
      toplam: seferler.length,
      aktif: seferler.filter((s) => ['BEKLEMEDE', 'SAHADA', 'OPERASYONDA', 'YOLDA'].includes(s.durum)).length,
      tamamlanan: seferler.filter((s) => s.durum === 'TAMAMLANDI').length,
      iptal: seferler.filter((s) => s.durum === 'IPTAL').length,
      imzaliIrsaliyeSayisi: seferler.filter((s) => s.irsaliye_durumu === 'IMZALANDI').length,
      toplamTonajKg: seferler.reduce((acc, s) => acc + (s.tonaj_kg || 0), 0),
    };

    res.json({
      basarili: true,
      ozet,
      seferler,
    });
  } catch (error: any) {
    console.error('Seferler Sorgu Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Sefer arşivi alınamadı.' });
  }
});

/**
 * GET /api/admin/sefer-detay/:id
 * Tek bir seferin tam yaşam döngüsü ve sürücü dijital imzasını döner
 */
adminRouter.get('/sefer-detay/:id', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id || '').trim();
    if (!uuidGecerliMi(id)) {
      res.status(404).json({ basarili: false, mesaj: 'Sefer kaydı bulunamadı.' });
      return;
    }
    const sonuc = await sorgu(
      `SELECT id, tir_id, plaka, kalkis_sehri, varis_sehri, randevu_tarihi, randevu_saati,
              sofor_ad_soyad, sofor_telefon, durum, is_gecikme, gecikme_suresi,
              kiosk_giris_saati, cikis_zamani, islem_bitis_zamani, olusturulma_tarihi,
              qr_kod, giris_turu, atanan_rampa_adi, rampa_cagri_zamani, cagri_durumu,
              irsaliye_no, yuk_cinsi, tonaj_kg, palet_sayisi, muhur_no, sofor_imzasi,
              irsaliye_tarihi, irsaliye_durumu, park_yeri, park_giris_zamani
       FROM randevular
       WHERE id = $1`,
      [id]
    );

    if (sonuc.rows.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'Sefer kaydı bulunamadı.' });
      return;
    }

    const r = sonuc.rows[0];
    const parkSuresiSn = sureSaniyeHesapla(r.park_giris_zamani, r.rampa_cagri_zamani);
    const rampaBitis = r.islem_bitis_zamani || (r.durum === 'YOLDA' ? r.cikis_zamani : null);
    const rampaSuresiSn = sureSaniyeHesapla(r.rampa_cagri_zamani, rampaBitis);
    const toplamSahaSuresiSn = sureSaniyeHesapla(r.kiosk_giris_saati, r.islem_bitis_zamani || r.cikis_zamani);

    res.json({
      basarili: true,
      sefer: {
        ...r,
        tonaj_kg: r.tonaj_kg != null ? Number(r.tonaj_kg) : null,
        parkSuresiSn,
        rampaSuresiSn,
        toplamSahaSuresiSn,
      },
    });
  } catch (error: any) {
    console.error('Sefer Detay Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Sefer detayı getirilemedi.' });
  }
});

// ================= MODÜL 4: İHLAL & RİSK DENETİMİ + FİLOYA TOPLU DUYURU =================

/**
 * GET /api/admin/ihlal-denetimi
 * Küresel ihlal sicilini filtreli döner + plaka bazlı risk karnesi üretir
 */
adminRouter.get('/ihlal-denetimi', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const { durum = 'TUMU', seviye = 'TUMU', sehir = 'TUMU', arama = '' } = req.query;

    const kosullar: string[] = [];
    const params: any[] = [];

    const temizDurum = durum.toString().trim().toUpperCase();
    if (temizDurum && temizDurum !== 'TUMU') {
      params.push(temizDurum);
      kosullar.push(`COALESCE(i.durum, 'ACIK') = $${params.length}`);
    }

    const temizSeviye = seviye.toString().trim().toUpperCase();
    if (temizSeviye && temizSeviye !== 'TUMU') {
      params.push(temizSeviye);
      kosullar.push(`COALESCE(i.seviye, 'ORTA') = $${params.length}`);
    }

    const temizSehir = sehirNormalizeEt(sehir.toString());
    if (temizSehir && temizSehir !== 'TUMU') {
      params.push(temizSehir);
      kosullar.push(
        `UPPER(TRANSLATE(COALESCE(i.sehir, 'GENEL'), 'İıŞşĞğÜüÖöÇç', 'IISSGGUUOOCC')) = $${params.length}`
      );
    }

    const temizArama = arama.toString().trim();
    if (temizArama) {
      params.push(`%${temizArama}%`);
      const idx = params.length;
      kosullar.push(
        `(i.plaka ILIKE $${idx} OR i.ihlal_tipi ILIKE $${idx} OR COALESCE(i.aciklama, '') ILIKE $${idx} OR COALESCE(k.kullanici_adi, '') ILIKE $${idx})`
      );
    }

    const whereSql = kosullar.length > 0 ? `WHERE ${kosullar.join(' AND ')}` : '';

    const [listeRes, sicilRes, ozetRes] = await Promise.all([
      sorgu(
        `SELECT i.id, i.randevu_id, i.plaka, i.ihlal_tipi, i.aciklama, i.tarih,
                COALESCE(i.sehir, 'GENEL') AS sehir,
                COALESCE(i.seviye, 'ORTA') AS seviye,
                COALESCE(i.ceza_puani, 15) AS ceza_puani,
                COALESCE(i.durum, 'ACIK') AS durum,
                COALESCE(i.kaynak, 'SISTEM') AS kaynak,
                i.cozum_notu, i.cozulme_tarihi,
                i.itiraz_nedeni, i.itiraz_tarihi, i.itiraz_sonucu,
                k.id AS surucu_id, k.kullanici_adi AS surucu_kullanici_adi,
                k.onay_durumu AS surucu_onay_durumu, k.sehir AS surucu_sehir
         FROM ihlal_kayitlari i
         LEFT JOIN LATERAL (
           SELECT id, kullanici_adi, onay_durumu, sehir
           FROM kullanicilar
           WHERE rol = 'SURUCU'
             AND LOWER(REPLACE(plaka, ' ', '')) = LOWER(REPLACE(i.plaka, ' ', ''))
           ORDER BY olusturulma_tarihi DESC
           LIMIT 1
         ) k ON true
         ${whereSql}
         ORDER BY i.tarih DESC
         LIMIT 200`,
        params
      ),
      sorgu(
        `SELECT UPPER(REPLACE(i.plaka, ' ', '')) AS temiz_plaka,
                MAX(i.plaka) AS plaka,
                COUNT(*)::int AS toplam_ihlal,
                COUNT(*) FILTER (WHERE COALESCE(i.durum, 'ACIK') IN ('ACIK', 'ITIRAZ_EDILDI'))::int AS acik_ihlal,
                COUNT(*) FILTER (WHERE COALESCE(i.durum, 'ACIK') IN ('ACIK', 'ITIRAZ_EDILDI') AND COALESCE(i.seviye, 'ORTA') = 'KRITIK')::int AS kritik_ihlal,
                COALESCE(SUM(CASE WHEN COALESCE(i.durum, 'ACIK') IN ('ACIK', 'ITIRAZ_EDILDI') THEN COALESCE(i.ceza_puani, 15) ELSE 0 END), 0)::int AS acik_ceza_puani,
                COALESCE(SUM(CASE WHEN COALESCE(i.durum, 'ACIK') <> 'IPTAL' THEN COALESCE(i.ceza_puani, 15) ELSE 0 END), 0)::int AS toplam_ceza_puani,
                MAX(i.tarih) AS son_ihlal_tarihi,
                MAX(k.id::text) AS surucu_id,
                MAX(k.kullanici_adi) AS surucu_kullanici_adi,
                MAX(k.onay_durumu) AS surucu_onay_durumu,
                MAX(k.sehir) AS surucu_sehir
         FROM ihlal_kayitlari i
         LEFT JOIN LATERAL (
           SELECT id, kullanici_adi, onay_durumu, sehir
           FROM kullanicilar
           WHERE rol = 'SURUCU'
             AND LOWER(REPLACE(plaka, ' ', '')) = LOWER(REPLACE(i.plaka, ' ', ''))
           ORDER BY olusturulma_tarihi DESC
           LIMIT 1
         ) k ON true
         GROUP BY UPPER(REPLACE(i.plaka, ' ', ''))
         ORDER BY acik_ceza_puani DESC, toplam_ihlal DESC`
      ),
      sorgu(
        `SELECT COUNT(*)::int AS toplam_ihlal,
                COUNT(*) FILTER (WHERE COALESCE(durum, 'ACIK') IN ('ACIK', 'ITIRAZ_EDILDI'))::int AS acik_ihlal,
                COUNT(*) FILTER (WHERE COALESCE(durum, 'ACIK') = 'ITIRAZ_EDILDI')::int AS itiraz_bekleyen,
                COUNT(*) FILTER (WHERE COALESCE(durum, 'ACIK') IN ('ACIK', 'ITIRAZ_EDILDI') AND COALESCE(seviye, 'ORTA') = 'KRITIK')::int AS kritik_ihlal,
                COUNT(*) FILTER (WHERE COALESCE(durum, 'ACIK') = 'COZULDU')::int AS cozulmus_ihlal
         FROM ihlal_kayitlari`
      ),
    ]);

    const plakaSicili = sicilRes.rows.map((r) => {
      const puan = Number(r.acik_ceza_puani || 0);
      const riskSeviyesi = puan >= 60 ? 'YUKSEK' : puan >= 30 ? 'DIKKAT' : 'NORMAL';
      return {
        ...r,
        acik_ceza_puani: puan,
        toplam_ceza_puani: Number(r.toplam_ceza_puani || 0),
        riskSeviyesi,
      };
    });

    const hamOzet = ozetRes.rows[0] || {};
    res.json({
      basarili: true,
      ozet: {
        toplamIhlal: hamOzet.toplam_ihlal || 0,
        acikIhlal: hamOzet.acik_ihlal || 0,
        itirazBekleyen: hamOzet.itiraz_bekleyen || 0,
        kritikIhlal: hamOzet.kritik_ihlal || 0,
        cozulmusIhlal: hamOzet.cozulmus_ihlal || 0,
        riskliPlakaSayisi: plakaSicili.filter((p) => p.riskSeviyesi !== 'NORMAL').length,
      },
      ihlaller: listeRes.rows,
      plakaSicili,
    });
  } catch (error: any) {
    console.error('İhlal Denetimi Sorgu Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'İhlal denetimi verileri alınamadı.' });
  }
});

/**
 * POST /api/admin/ihlal-ekle
 * Yönetici tarafından manuel saha/güvenlik/mühür ihlal tutanağı ekler
 */
adminRouter.post('/ihlal-ekle', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const { plaka, ihlalTipi, sehir, seviye, cezaPuani, aciklama, bildirimGonder } = req.body;

    if (!plaka || !ihlalTipi || !aciklama) {
      res.status(400).json({ basarili: false, mesaj: 'Plaka, ihlal tipi ve açıklama zorunludur.' });
      return;
    }

    const temizPlaka = plaka.toString().trim().toUpperCase().replace(/\s+/g, '');
    const gecerliSeviye = ['DUSUK', 'ORTA', 'KRITIK'].includes(String(seviye).toUpperCase())
      ? String(seviye).toUpperCase()
      : 'ORTA';
    const netPuan = Math.max(5, Math.min(100, Number(cezaPuani) || 20));
    const temizSehir = sehir ? sehirNormalizeEt(String(sehir)) : 'GENEL';

    const aktifSeferRes = await sorgu(
      `SELECT id FROM randevular
       WHERE LOWER(REPLACE(plaka, ' ', '')) = LOWER($1)
         AND durum NOT IN ('TAMAMLANDI', 'IPTAL')
       ORDER BY olusturulma_tarihi DESC
       LIMIT 1`,
      [temizPlaka]
    );
    const aktifRandevuId = aktifSeferRes.rows[0]?.id || null;

    const kayitRes = await sorgu(
      `INSERT INTO ihlal_kayitlari
        (randevu_id, plaka, ihlal_tipi, aciklama, sehir, seviye, ceza_puani, durum, kaynak)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'ACIK', 'YONETICI')
       RETURNING *`,
      [aktifRandevuId, temizPlaka, ihlalTipi.toString().trim(), aciklama.toString().trim(), temizSehir, gecerliSeviye, netPuan]
    );

    if (bildirimGonder) {
      const surucuRes = await sorgu(
        `SELECT id, plaka FROM kullanicilar
         WHERE rol = 'SURUCU' AND LOWER(REPLACE(plaka, ' ', '')) = LOWER($1)
         LIMIT 1`,
        [temizPlaka]
      );
      const surucuId = surucuRes.rows[0]?.id || null;
      await sorgu(
        `INSERT INTO bildirimler (tir_id, plaka, baslik, mesaj, tip, operasyon_tipi)
         VALUES ($1, $2, $3, $4, 'IHLAL_BILDIRIMI', 'YONETICI_DENETIM')`,
        [
          surucuId,
          temizPlaka,
          `⚠️ İhlal Tutanağı: ${ihlalTipi.toString().trim()} (-${netPuan} Puan)`,
          `${temizSehir} denetim kaydı: ${aciklama.toString().trim()}`,
        ]
      );
    }

    res.json({
      basarili: true,
      mesaj: `${temizPlaka} plakası için ihlal tutanağı kaydedildi.`,
      ihlal: kayitRes.rows[0],
    });
  } catch (error: any) {
    console.error('İhlal Ekleme Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'İhlal tutanağı kaydedilemedi.' });
  }
});

/**
 * POST /api/admin/ihlal-durum/:id
 * İhlal tutanağını çözüldü / iptal (itiraz kabul) veya tekrar açık durumuna alır
 */
adminRouter.post('/ihlal-durum/:id', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id || '').trim();
    if (!uuidGecerliMi(id)) {
      res.status(404).json({ basarili: false, mesaj: 'İhlal kaydı bulunamadı.' });
      return;
    }

    const durum = String(req.body?.durum || '').trim().toUpperCase();
    const cozumNotu = req.body?.cozumNotu ? String(req.body.cozumNotu).trim() : null;

    if (!['ACIK', 'COZULDU', 'IPTAL'].includes(durum)) {
      res.status(400).json({ basarili: false, mesaj: 'Geçersiz durum değeri.' });
      return;
    }

    const cozulmeTarihi = durum === 'ACIK' ? null : new Date();
    const sonuc = await sorgu(
      `UPDATE ihlal_kayitlari
       SET durum = $1,
           cozum_notu = COALESCE($2, cozum_notu),
           cozulme_tarihi = $3
       WHERE id = $4
       RETURNING *`,
      [durum, cozumNotu, cozulmeTarihi, id]
    );

    if (sonuc.rows.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'İhlal kaydı bulunamadı.' });
      return;
    }

    res.json({
      basarili: true,
      mesaj: `Tutanak durumu "${durum}" olarak güncellendi.`,
      ihlal: sonuc.rows[0],
    });
  } catch (error: any) {
    console.error('İhlal Durum Güncelleme Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Tutanak durumu güncellenemedi.' });
  }
});

/**
 * POST /api/admin/ihlal-itiraz-karar/:id
 * Sürücünün ihlal tutanağı itirazını kabul (IPTAL) veya red (ACIK) olarak sonuçlandırır ve sürücüye bildirim gönderir
 */
adminRouter.post('/ihlal-itiraz-karar/:id', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id || '').trim();
    if (!uuidGecerliMi(id)) {
      res.status(404).json({ basarili: false, mesaj: 'İhlal kaydı bulunamadı.' });
      return;
    }

    const karar = String(req.body?.karar || '').trim().toUpperCase();
    const kararNotu = String(req.body?.kararNotu || '').trim();

    if (!['KABUL', 'RED'].includes(karar)) {
      res.status(400).json({ basarili: false, mesaj: 'Karar yalnızca KABUL veya RED olabilir.' });
      return;
    }

    const yeniDurum = karar === 'KABUL' ? 'IPTAL' : 'ACIK';
    const varsayilanNot =
      karar === 'KABUL'
        ? 'Sürücü itirazı yönetici tarafından haklı bulunarak tutanak iptal edildi.'
        : 'Sürücü itirazı incelendi; saha kayıtları doğrultusunda tutanak geçerli sayıldı.';
    const nihaiNot = kararNotu || varsayilanNot;

    const sonuc = await sorgu(
      `UPDATE ihlal_kayitlari
       SET durum = $1,
           itiraz_sonucu = $2,
           cozum_notu = $3,
           cozulme_tarihi = NOW()
       WHERE id = $4
       RETURNING *`,
      [yeniDurum, karar, nihaiNot, id]
    );

    if (sonuc.rows.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'İhlal kaydı bulunamadı.' });
      return;
    }

    const guncel = sonuc.rows[0];

    // Sürücüye karar bildirimi gönder (Yönetici Duyuru & Tutanak kanalına düşer)
    const surucuRes = await sorgu(
      `SELECT id FROM kullanicilar
       WHERE rol = 'SURUCU' AND LOWER(REPLACE(plaka, ' ', '')) = LOWER(REPLACE($1, ' ', ''))
       LIMIT 1`,
      [guncel.plaka]
    );
    const surucuId = surucuRes.rows[0]?.id || null;
    const bildirimBaslik =
      karar === 'KABUL'
        ? `✓ İtiraz Kabul Edildi: ${guncel.ihlal_tipi}`
        : `✕ İtiraz Reddedildi: ${guncel.ihlal_tipi}`;
    const bildirimMesaj =
      karar === 'KABUL'
        ? `${guncel.plaka} plakalı aracınızın itirazı onaylandı ve ${guncel.ceza_puani} ceza puanı iptal edildi. Yönetici Notu: ${nihaiNot}`
        : `${guncel.plaka} plakalı aracınızın itirazı reddedildi (${guncel.ceza_puani} ceza puanı geçerlidir). Yönetici Notu: ${nihaiNot}`;

    await sorgu(
      `INSERT INTO bildirimler (tir_id, plaka, baslik, mesaj, tip, operasyon_tipi)
       VALUES ($1, $2, $3, $4, 'IHLAL_BILDIRIMI', 'YONETICI_DENETIM')`,
      [surucuId, guncel.plaka, bildirimBaslik, bildirimMesaj]
    );

    res.json({
      basarili: true,
      mesaj:
        karar === 'KABUL'
          ? `${guncel.plaka} itirazı kabul edildi, tutanak iptal edildi ve sürücü bilgilendirildi.`
          : `${guncel.plaka} itirazı reddedildi, tutanak aktif tutuldu ve sürücü bilgilendirildi.`,
      ihlal: guncel,
    });
  } catch (error: any) {
    console.error('İhlal İtiraz Karar Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'İtiraz kararı kaydedilemedi.' });
  }
});

/**
 * GET /api/admin/duyurular
 * Yönetici tarafından yayınlanmış filo duyurularını ve okunma oranlarını döner
 */
adminRouter.get('/duyurular', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const sonuc = await sorgu(
      `SELECT MIN(id::text) AS id,
              baslik,
              mesaj,
              tip,
              COALESCE(operasyon_tipi, 'TUM_FILO') AS hedef,
              COUNT(*)::int AS alici_sayisi,
              COUNT(*) FILTER (WHERE okundu = true)::int AS okunma_sayisi,
              MAX(olusturulma_tarihi) AS tarih
       FROM bildirimler
       WHERE tip IN ('YONETICI_DUYURU', 'YONETICI_ACIL')
       GROUP BY baslik, mesaj, tip, COALESCE(operasyon_tipi, 'TUM_FILO'), DATE_TRUNC('minute', olusturulma_tarihi)
       ORDER BY tarih DESC
       LIMIT 20`
    );

    res.json({
      basarili: true,
      duyurular: sonuc.rows,
    });
  } catch (error: any) {
    console.error('Duyuru Geçmişi Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Duyuru geçmişi alınamadı.' });
  }
});

/**
 * POST /api/admin/duyuru-gonder
 * Tüm filoya, belirli şehirdeki araçlara veya tek plakaya anlık bildirim gönderir
 */
adminRouter.post('/duyuru-gonder', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const { hedefTipi = 'TUMU', hedefDeger = '', oncelik = 'BILGI', baslik, mesaj } = req.body;

    if (!baslik || !mesaj) {
      res.status(400).json({ basarili: false, mesaj: 'Duyuru başlığı ve mesaj metni zorunludur.' });
      return;
    }

    const temizHedefTip = String(hedefTipi).trim().toUpperCase();
    const temizDeger = String(hedefDeger || '').trim();
    let suruculerRes;
    let hedefEtiketi = 'TUM_FILO';

    if (temizHedefTip === 'SEHIR') {
      if (!temizDeger) {
        res.status(400).json({ basarili: false, mesaj: 'Hedef şehir seçilmelidir.' });
        return;
      }
      const normSehir = sehirNormalizeEt(temizDeger);
      hedefEtiketi = `SEHIR:${normSehir}`;
      suruculerRes = await sorgu(
        `SELECT id, plaka, kullanici_adi
         FROM kullanicilar
         WHERE rol = 'SURUCU'
           AND onay_durumu = 'ONAYLANDI'
           AND UPPER(TRANSLATE(COALESCE(sehir, ''), 'İıŞşĞğÜüÖöÇç', 'IISSGGUUOOCC')) = $1`,
        [normSehir]
      );
    } else if (temizHedefTip === 'PLAKA') {
      if (!temizDeger) {
        res.status(400).json({ basarili: false, mesaj: 'Hedef plaka girilmelidir.' });
        return;
      }
      const temizPlaka = temizDeger.toUpperCase().replace(/\s+/g, '');
      hedefEtiketi = `PLAKA:${temizPlaka}`;
      suruculerRes = await sorgu(
        `SELECT id, plaka, kullanici_adi
         FROM kullanicilar
         WHERE rol = 'SURUCU'
           AND UPPER(REPLACE(COALESCE(plaka, kullanici_adi), ' ', '')) = $1`,
        [temizPlaka]
      );
    } else {
      suruculerRes = await sorgu(
        `SELECT id, plaka, kullanici_adi
         FROM kullanicilar
         WHERE rol = 'SURUCU' AND onay_durumu = 'ONAYLANDI'`
      );
    }

    const alicilar = suruculerRes.rows;
    if (alicilar.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'Seçilen hedef kriterine uyan sürücü bulunamadı.' });
      return;
    }

    const bildirimTip = String(oncelik).toUpperCase() === 'ACIL' ? 'YONETICI_ACIL' : 'YONETICI_DUYURU';
    const values: string[] = [];
    const params: any[] = [];

    alicilar.forEach((s: any) => {
      const base = params.length;
      params.push(
        s.id,
        s.plaka || s.kullanici_adi,
        baslik.toString().trim(),
        mesaj.toString().trim(),
        bildirimTip,
        hedefEtiketi
      );
      values.push(`($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6})`);
    });

    await sorgu(
      `INSERT INTO bildirimler (tir_id, plaka, baslik, mesaj, tip, operasyon_tipi)
       VALUES ${values.join(', ')}`,
      params
    );

    res.json({
      basarili: true,
      aliciSayisi: alicilar.length,
      mesaj: `Duyuru ${alicilar.length} sürücünün bildirim merkezine başarıyla iletildi.`,
    });
  } catch (error: any) {
    console.error('Toplu Duyuru Gönderme Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Duyuru gönderilemedi.' });
  }
});

// ================= MODÜL 5: TERMİNAL PERSONEL YÖNETİMİ =================

const PERSONEL_ROLLERI = ['OPERATOR', 'KIOSK'] as const;
const TERMINAL_SEHIRLERI = ['ISTANBUL', 'ANKARA', 'IZMIR'] as const;

/**
 * GET /api/admin/personel
 * İstanbul, Ankara ve İzmir terminallerindeki Operatör ve Kiosk hesaplarını listeler
 */
adminRouter.get('/personel', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const sonuc = await sorgu(
      `SELECT id, kullanici_adi, rol, sehir, COALESCE(onay_durumu, 'ONAYLANDI') AS onay_durumu, olusturulma_tarihi
       FROM kullanicilar
       WHERE rol IN ('OPERATOR', 'KIOSK')
       ORDER BY sehir ASC, rol ASC, kullanici_adi ASC`
    );

    const personeller = sonuc.rows;
    res.json({
      basarili: true,
      ozet: {
        toplam: personeller.length,
        operatorSayisi: personeller.filter((p) => p.rol === 'OPERATOR').length,
        kioskSayisi: personeller.filter((p) => p.rol === 'KIOSK').length,
        aktifSayisi: personeller.filter((p) => p.onay_durumu !== 'REDDEDILDI').length,
      },
      personeller,
    });
  } catch (error: any) {
    console.error('Personel Listesi Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Terminal personelleri listelenemedi.' });
  }
});

/**
 * POST /api/admin/personel-ekle
 * Yeni Operatör veya Kiosk terminal hesabı oluşturur
 */
adminRouter.post('/personel-ekle', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const { kullaniciAdi, sifre, rol, sehir } = req.body;

    const temizKullaniciAdi = String(kullaniciAdi || '').trim().toLowerCase().replace(/\s+/g, '_');
    const temizRol = String(rol || '').trim().toUpperCase();
    const temizSehir = sehirNormalizeEt(String(sehir || ''));
    const hamSifre = String(sifre || '');

    if (!temizKullaniciAdi || temizKullaniciAdi.length < 3) {
      res.status(400).json({ basarili: false, mesaj: 'Kullanıcı adı en az 3 karakter olmalıdır.' });
      return;
    }
    if (!hamSifre || hamSifre.length < 6) {
      res.status(400).json({ basarili: false, mesaj: 'Şifre en az 6 karakter olmalıdır.' });
      return;
    }
    if (!PERSONEL_ROLLERI.includes(temizRol as any)) {
      res.status(400).json({ basarili: false, mesaj: 'Rol yalnızca OPERATOR veya KIOSK olabilir.' });
      return;
    }
    if (!TERMINAL_SEHIRLERI.includes(temizSehir as any)) {
      res.status(400).json({ basarili: false, mesaj: 'Geçerli bir terminal şehri (İSTANBUL, ANKARA, İZMİR) seçiniz.' });
      return;
    }

    const mevcut = await sorgu(
      `SELECT id FROM kullanicilar WHERE LOWER(kullanici_adi) = LOWER($1) LIMIT 1`,
      [temizKullaniciAdi]
    );
    if (mevcut.rows.length > 0) {
      res.status(409).json({ basarili: false, mesaj: `"${temizKullaniciAdi}" kullanıcı adı zaten kayıtlı.` });
      return;
    }

    const sifreHash = await bcrypt.hash(hamSifre, 10);
    const ekleRes = await sorgu(
      `INSERT INTO kullanicilar (kullanici_adi, sifre, rol, sehir, plaka, onay_durumu)
       VALUES ($1, $2, $3, $4, NULL, 'ONAYLANDI')
       RETURNING id, kullanici_adi, rol, sehir, onay_durumu, olusturulma_tarihi`,
      [temizKullaniciAdi, sifreHash, temizRol, temizSehir]
    );

    res.status(201).json({
      basarili: true,
      mesaj: `${temizSehir} terminali için ${temizKullaniciAdi} (${temizRol}) hesabı oluşturuldu.`,
      personel: ekleRes.rows[0],
    });
  } catch (error: any) {
    console.error('Personel Ekleme Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Personel hesabı oluşturulamadı.' });
  }
});

/**
 * POST /api/admin/personel-durum/:id
 * Terminal personel hesabını aktif (ONAYLANDI) veya pasif (REDDEDILDI) yapar
 */
adminRouter.post('/personel-durum/:id', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id || '').trim();
    if (!uuidGecerliMi(id)) {
      res.status(404).json({ basarili: false, mesaj: 'Personel hesabı bulunamadı.' });
      return;
    }

    const yeniDurum = String(req.body?.durum || '').trim().toUpperCase();
    if (!['ONAYLANDI', 'REDDEDILDI'].includes(yeniDurum)) {
      res.status(400).json({ basarili: false, mesaj: 'Geçersiz hesap durumu.' });
      return;
    }

    const sonuc = await sorgu(
      `UPDATE kullanicilar
       SET onay_durumu = $1
       WHERE id = $2 AND rol IN ('OPERATOR', 'KIOSK')
       RETURNING id, kullanici_adi, rol, sehir, onay_durumu`,
      [yeniDurum, id]
    );

    if (sonuc.rows.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'Personel hesabı bulunamadı.' });
      return;
    }

    const p = sonuc.rows[0];
    res.json({
      basarili: true,
      mesaj: `${p.kullanici_adi} hesabı ${yeniDurum === 'ONAYLANDI' ? 'aktif edildi' : 'pasife alındı'}.`,
      personel: p,
    });
  } catch (error: any) {
    console.error('Personel Durum Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Personel hesap durumu güncellenemedi.' });
  }
});

/**
 * POST /api/admin/personel-sifre/:id
 * Terminal personelinin şifresini yönetici tarafından sıfırlar
 */
adminRouter.post('/personel-sifre/:id', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id || '').trim();
    if (!uuidGecerliMi(id)) {
      res.status(404).json({ basarili: false, mesaj: 'Personel hesabı bulunamadı.' });
      return;
    }

    const yeniSifre = String(req.body?.yeniSifre || '');
    if (yeniSifre.length < 6) {
      res.status(400).json({ basarili: false, mesaj: 'Yeni şifre en az 6 karakter olmalıdır.' });
      return;
    }

    const sifreHash = await bcrypt.hash(yeniSifre, 10);
    const sonuc = await sorgu(
      `UPDATE kullanicilar
       SET sifre = $1
       WHERE id = $2 AND rol IN ('OPERATOR', 'KIOSK')
       RETURNING id, kullanici_adi, rol, sehir`,
      [sifreHash, id]
    );

    if (sonuc.rows.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'Personel hesabı bulunamadı.' });
      return;
    }

    res.json({
      basarili: true,
      mesaj: `${sonuc.rows[0].kullanici_adi} kullanıcısının şifresi başarıyla güncellendi.`,
    });
  } catch (error: any) {
    console.error('Personel Şifre Sıfırlama Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Şifre güncellenemedi.' });
  }
});

/**
 * DELETE /api/admin/personel-sil/:id
 * Terminal personel hesabını kalıcı olarak siler (YONETICI silinemez)
 */
adminRouter.delete('/personel-sil/:id', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id || '').trim();
    if (!uuidGecerliMi(id)) {
      res.status(404).json({ basarili: false, mesaj: 'Personel hesabı bulunamadı.' });
      return;
    }

    const sonuc = await sorgu(
      `DELETE FROM kullanicilar
       WHERE id = $1 AND rol IN ('OPERATOR', 'KIOSK')
       RETURNING id, kullanici_adi, rol`,
      [id]
    );

    if (sonuc.rows.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'Silinecek personel hesabı bulunamadı.' });
      return;
    }

    res.json({
      basarili: true,
      mesaj: `${sonuc.rows[0].kullanici_adi} (${sonuc.rows[0].rol}) hesabı sistemden kaldırıldı.`,
    });
  } catch (error: any) {
    console.error('Personel Silme Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Personel hesabı silinemedi.' });
  }
});

// ================= MODÜL 6: YÜK HAVUZU & DİREKT SEFER ATAMA MERKEZİ =================

async function yukuAracaAta(
  yuk: any,
  hedefPlaka: string,
  randevuTarihi?: string,
  randevuSaati?: string
): Promise<{ basarili: boolean; durumKodu?: number; mesaj: string; randevu?: any }> {
  const temizPlaka = hedefPlaka.trim().toUpperCase().replace(/\s+/g, '');
  const surucuRes = await sorgu(
    `SELECT id, kullanici_adi, plaka, sehir
     FROM kullanicilar
     WHERE rol = 'SURUCU' AND onay_durumu = 'ONAYLANDI'
       AND UPPER(REPLACE(COALESCE(plaka, ''), ' ', '')) = $1
     LIMIT 1`,
    [temizPlaka]
  );

  if (surucuRes.rows.length === 0) {
    return { basarili: false, durumKodu: 404, mesaj: `${temizPlaka} plakalı onaylı sürücü bulunamadı.` };
  }

  const surucu = surucuRes.rows[0];
  const aktifKontrol = await sorgu(
    `SELECT id FROM randevular
     WHERE LOWER(REPLACE(plaka, ' ', '')) = LOWER(REPLACE($1, ' ', ''))
       AND durum NOT IN ('TAMAMLANDI', 'IPTAL')
     LIMIT 1`,
    [surucu.plaka]
  );

  if (aktifKontrol.rows.length > 0) {
    return { basarili: false, durumKodu: 400, mesaj: `${surucu.plaka} plakalı aracın üzerinde zaten bitmemiş aktif bir sefer var.` };
  }

  const bugunStr = new Date().toISOString().split('T')[0];
  const netTarih = randevuTarihi || bugunStr;
  const netSaat = randevuSaati || '10:00';
  const benzersizEk = Math.random().toString(36).substring(2, 7).toUpperCase();
  const qrKod = `QR-${surucu.plaka.replace(/\s+/g, '')}-${benzersizEk}`;

  const sonSoforRes = await sorgu(
    `SELECT sofor_ad_soyad, sofor_telefon
     FROM randevular
     WHERE LOWER(REPLACE(plaka, ' ', '')) = LOWER(REPLACE($1, ' ', ''))
       AND sofor_ad_soyad IS NOT NULL
     ORDER BY olusturulma_tarihi DESC
     LIMIT 1`,
    [surucu.plaka]
  );
  const netSoforAd = sonSoforRes.rows[0]?.sofor_ad_soyad || surucu.kullanici_adi || surucu.plaka;
  const netSoforTel = sonSoforRes.rows[0]?.sofor_telefon || 'Belirtilmedi';

  const randevuRes = await sorgu(
    `INSERT INTO randevular (
      tir_id, plaka, kalkis_sehri, varis_sehri,
      randevu_tarihi, randevu_saati, sofor_ad_soyad,
      sofor_telefon, qr_kod, durum, irsaliye_durumu,
      yuk_id, yuk_cinsi, tonaj_kg, palet_sayisi, navlun_tl
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'BEKLEMEDE', 'YOK', $10, $11, $12, $13, $14)
    RETURNING *`,
    [
      surucu.id,
      surucu.plaka,
      yuk.kalkis_sehri,
      yuk.varis_sehri,
      netTarih,
      netSaat,
      netSoforAd,
      netSoforTel,
      qrKod,
      yuk.id,
      yuk.yuk_cinsi,
      yuk.tonaj_kg,
      yuk.palet_sayisi,
      yuk.navlun_tl || 0,
    ]
  );

  const yeniRandevu = randevuRes.rows[0];
  await sorgu(
    `UPDATE yuk_havuzu
     SET durum = 'ATANDI',
         atanan_tir_id = $1,
         atanan_plaka = $2,
         randevu_id = $3,
         atanma_tarihi = NOW()
     WHERE id = $4`,
    [surucu.id, surucu.plaka, yeniRandevu.id, yuk.id]
  );

  await sorgu(
    `INSERT INTO bildirimler (randevu_id, tir_id, plaka, baslik, mesaj, tip, operasyon_tipi)
     VALUES ($1, $2, $3, $4, $5, 'YONETICI_DUYURU', 'SEFER_ATAMA')`,
    [
      yeniRandevu.id,
      surucu.id,
      surucu.plaka,
      `📦 Yeni Sefer Atandı: ${yuk.kalkis_sehri} → ${yuk.varis_sehri}`,
      `${yuk.musteri_adi} yükü (${yuk.yuk_cinsi}, ${Number(yuk.tonaj_kg).toLocaleString('tr-TR')} kg) aracınıza atandı. Kapı giriş saati: ${netTarih} ${netSaat}. QR kodunuz hazır.`,
    ]
  );

  return {
    basarili: true,
    mesaj: `${yuk.musteri_adi} yükü ${surucu.plaka} aracına atandı ve kapı QR kodu oluşturuldu.`,
    randevu: yeniRandevu,
  };
}

/**
 * GET /api/admin/yuk-havuzu
 * Yük havuzu listesi, özet KPI'lar ve atama için müsait sürücüleri döner
 */
adminRouter.get('/yuk-havuzu', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const [yukRes, surucuRes] = await Promise.all([
      sorgu(
        `SELECT y.*,
                TO_CHAR(COALESCE(y.baslangic_tarihi, CURRENT_DATE), 'YYYY-MM-DD') AS baslangic_tarihi,
                TO_CHAR(COALESCE(y.bitis_tarihi, CURRENT_DATE + INTERVAL '3 days'), 'YYYY-MM-DD') AS bitis_tarihi,
                r.durum AS randevu_durumu, r.qr_kod
         FROM yuk_havuzu y
         LEFT JOIN randevular r ON y.randevu_id = r.id
         ORDER BY CASE WHEN y.durum = 'HAVUZDA' AND y.oncelik = 'ACIL' THEN 0 WHEN y.durum = 'HAVUZDA' THEN 1 ELSE 2 END, y.olusturulma_tarihi DESC
         LIMIT 100`
      ),
      sorgu(
        `SELECT k.id, k.kullanici_adi, k.plaka, k.sehir,
                EXISTS (
                  SELECT 1 FROM randevular r
                  WHERE LOWER(REPLACE(r.plaka, ' ', '')) = LOWER(REPLACE(k.plaka, ' ', ''))
                    AND r.durum NOT IN ('TAMAMLANDI', 'IPTAL')
                ) AS aktif_sefer_var
         FROM kullanicilar k
         WHERE k.rol = 'SURUCU' AND k.onay_durumu = 'ONAYLANDI'
         ORDER BY aktif_sefer_var ASC, k.plaka ASC`
      ),
    ]);

    const yukler = yukRes.rows.map((y) => ({
      ...y,
      tonaj_kg: Number(y.tonaj_kg),
      navlun_tl: Number(y.navlun_tl || 0),
    }));

    res.json({
      basarili: true,
      ozet: {
        havuzda: yukler.filter((y) => y.durum === 'HAVUZDA').length,
        atandi: yukler.filter((y) => y.durum === 'ATANDI').length,
        yolda: yukler.filter((y) => y.durum === 'YOLDA').length,
        teslim: yukler.filter((y) => y.durum === 'TESLIM_EDILDI').length,
        toplamNavlun: yukler
          .filter((y) => y.durum !== 'IPTAL')
          .reduce((acc, y) => acc + (y.navlun_tl || 0), 0),
      },
      yukler,
      suruculer: surucuRes.rows,
    });
  } catch (error: any) {
    console.error('Admin Yük Havuzu Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Yük havuzu verileri alınamadı.' });
  }
});

/**
 * POST /api/admin/yuk-olustur
 * Açık havuza veya doğrudan bir plakaya yeni yük emri oluşturur
 */
adminRouter.post('/yuk-olustur', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const {
      musteriAdi,
      kalkisSehri,
      varisSehri,
      yukCinsi,
      tonajKg,
      paletSayisi,
      navlunTl,
      oncelik = 'NORMAL',
      notlar = '',
      baslangicTarihi,
      bitisTarihi,
      hedefPlaka = '',
      randevuTarihi,
      randevuSaati,
    } = req.body;

    const temizKalkis = sehirNormalizeEt(String(kalkisSehri || ''));
    const temizVaris = sehirNormalizeEt(String(varisSehri || ''));

    if (!musteriAdi || !temizKalkis || !temizVaris || !yukCinsi || !tonajKg) {
      res.status(400).json({ basarili: false, mesaj: 'Müşteri, güzergah, yük cinsi ve tonaj zorunludur.' });
      return;
    }
    if (temizKalkis === temizVaris) {
      res.status(400).json({ basarili: false, mesaj: 'Kalkış ve varış şehri aynı olamaz.' });
      return;
    }

    const bugunStr = new Date().toISOString().split('T')[0];
    const ucGunSonraStr = new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0];
    const netBaslangic = baslangicTarihi ? String(baslangicTarihi).trim().slice(0, 10) : bugunStr;
    const netBitis = bitisTarihi ? String(bitisTarihi).trim().slice(0, 10) : ucGunSonraStr;

    if (netBitis < netBaslangic) {
      res.status(400).json({ basarili: false, mesaj: 'Bitiş tarihi başlangıç tarihinden önce olamaz.' });
      return;
    }

    const temizOncelik = String(oncelik).toUpperCase() === 'ACIL' ? 'ACIL' : 'NORMAL';
    const yukRes = await sorgu(
      `INSERT INTO yuk_havuzu
        (musteri_adi, kalkis_sehri, varis_sehri, yuk_cinsi, tonaj_kg, palet_sayisi, navlun_tl, oncelik, notlar, baslangic_tarihi, bitis_tarihi, durum)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::date, $11::date, 'HAVUZDA')
       RETURNING *`,
      [
        String(musteriAdi).trim(),
        temizKalkis,
        temizVaris,
        String(yukCinsi).trim(),
        Math.max(500, Number(tonajKg) || 10000),
        Math.max(1, Number(paletSayisi) || 20),
        Math.max(0, Number(navlunTl) || 0),
        temizOncelik,
        String(notlar || '').trim() || null,
        netBaslangic,
        netBitis,
      ]
    );

    const yeniYuk = yukRes.rows[0];
    if (hedefPlaka && String(hedefPlaka).trim()) {
      const atama = await yukuAracaAta(yeniYuk, String(hedefPlaka), randevuTarihi, randevuSaati);
      if (!atama.basarili) {
        // Yük havuzda kalır ama atama hatası kullanıcıya bildirilir
        res.status(atama.durumKodu || 400).json({
          basarili: false,
          mesaj: `Yük havuza eklendi ancak atama yapılamadı: ${atama.mesaj}`,
          yuk: yeniYuk,
        });
        return;
      }
      res.status(201).json({ basarili: true, mesaj: atama.mesaj, yuk: yeniYuk, randevu: atama.randevu });
      return;
    }

    res.status(201).json({
      basarili: true,
      mesaj: `${yeniYuk.musteri_adi} yük emri açık yük havuzuna eklendi.`,
      yuk: yeniYuk,
    });
  } catch (error: any) {
    console.error('Yük Oluşturma Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Yük emri oluşturulamadı.' });
  }
});

/**
 * POST /api/admin/yuk-ata/:id
 * Havuzda bekleyen bir yükü doğrudan bir plakaya atar
 */
adminRouter.post('/yuk-ata/:id', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id || '').trim();
    if (!uuidGecerliMi(id)) {
      res.status(404).json({ basarili: false, mesaj: 'Yük emri bulunamadı.' });
      return;
    }

    const { hedefPlaka, randevuTarihi, randevuSaati } = req.body;
    if (!hedefPlaka) {
      res.status(400).json({ basarili: false, mesaj: 'Atanacak plaka seçilmelidir.' });
      return;
    }

    const yukRes = await sorgu(`SELECT * FROM yuk_havuzu WHERE id = $1 AND durum = 'HAVUZDA' LIMIT 1`, [id]);
    if (yukRes.rows.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'Yük emri bulunamadı veya zaten atanmış.' });
      return;
    }

    const atama = await yukuAracaAta(yukRes.rows[0], String(hedefPlaka), randevuTarihi, randevuSaati);
    if (!atama.basarili) {
      res.status(atama.durumKodu || 400).json({ basarili: false, mesaj: atama.mesaj });
      return;
    }

    res.json({ basarili: true, mesaj: atama.mesaj, randevu: atama.randevu });
  } catch (error: any) {
    console.error('Yük Atama Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Yük ataması yapılamadı.' });
  }
});

/**
 * DELETE /api/admin/yuk-iptal/:id
 * Havuzdaki veya henüz kapıya girmemiş atanmış yükü iptal eder
 */
adminRouter.delete('/yuk-iptal/:id', async (req: YetkiliRequest, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id || '').trim();
    if (!uuidGecerliMi(id)) {
      res.status(404).json({ basarili: false, mesaj: 'Yük emri bulunamadı.' });
      return;
    }

    const yukRes = await sorgu(`SELECT * FROM yuk_havuzu WHERE id = $1 LIMIT 1`, [id]);
    if (yukRes.rows.length === 0) {
      res.status(404).json({ basarili: false, mesaj: 'Yük emri bulunamadı.' });
      return;
    }

    const yuk = yukRes.rows[0];
    if (['YOLDA', 'TESLIM_EDILDI'].includes(yuk.durum)) {
      res.status(400).json({ basarili: false, mesaj: 'Yolda olan veya teslim edilmiş yük iptal edilemez.' });
      return;
    }

    if (yuk.randevu_id) {
      await sorgu(`UPDATE randevular SET durum = 'IPTAL' WHERE id = $1 AND durum = 'BEKLEMEDE'`, [yuk.randevu_id]);
    }
    await sorgu(`UPDATE yuk_havuzu SET durum = 'IPTAL' WHERE id = $1`, [id]);

    res.json({ basarili: true, mesaj: `${yuk.musteri_adi} yük emri iptal edildi.` });
  } catch (error: any) {
    console.error('Yük İptal Hatası:', error);
    res.status(500).json({ basarili: false, mesaj: 'Yük emri iptal edilemedi.' });
  }
});

