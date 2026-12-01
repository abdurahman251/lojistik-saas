import { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import Logo from './Logo';
import {
  Truck,
  User,
  CheckCircle2,
  XCircle,
  Clock,
  LogOut,
  RotateCcw,
  MapPin,
  AlertTriangle,
  Lock,
  Trash2,
  Calendar,
  Navigation,
  Compass,
  Activity,
  ShieldAlert,
  FileText,
  Phone,
  Package,
  Radio,
  Maximize2,
  SquareParking,
  Zap,
  Search,
  Download,
  Printer,
  X,
  Eye,
  ShieldCheck,
  Inbox,
  Megaphone,
  Send,
  Plus,
  Ban,
  CheckCheck,
  Users,
  KeyRound,
  UserPlus,
} from 'lucide-react';
import { KullaniciBilgisi } from '../App';
import { authFetch } from '../api';

interface YoneticiPaneliProps {
  kullanici: KullaniciBilgisi;
  onCikis: () => void;
}

interface SurucuKaydi {
  id: string;
  kullanici_adi: string;
  plaka: string;
  sehir: string;
  rol: string;
  onay_durumu: 'BEKLEMEDE' | 'ONAYLANDI' | 'REDDEDILDI';
  olusturulma_tarihi: string;
}

interface TerminalOzeti {
  sehir: string;
  ad: string;
  kod: string;
  enlem: number;
  boylam: number;
  toplamRampa: number;
  doluRampa: number;
  bakimRampa: number;
  musaitRampa: number;
  parkDolu: number;
  parkKapasite: number;
  gelenYolda: number;
  bekleyenRandevu: number;
  dolulukOrani: number;
}

interface YoldakiHaritaAraci {
  id: string;
  plaka: string;
  soforAdSoyad: string;
  soforTelefon: string;
  kalkisSehri: string;
  varisSehri: string;
  cikisZamani?: string | null;
  yukCinsi?: string | null;
  tonajKg?: number | null;
  paletSayisi?: number | null;
  irsaliyeNo?: string | null;
  isGecikme: boolean;
  enlem: number;
  boylam: number;
  konumKaynagi: 'CIHAZ_GPS' | 'ROTA_HESAPLAMA';
  mevki: string;
  ilerlemeYuzdesi: number;
  katEdilenKm?: number;
  kalanKm?: number;
  kalanDakika: number;
  tahminiVarisSaati?: string;
  hizKmS?: number;
  yonAcisi?: number;
  hatAdi: string;
  mesafeKm: number;
  sonSinyalZamani?: string | null;
  tamamlananNoktalar?: [number, number][];
  kalanNoktalar?: [number, number][];
}

interface DarbogazUyarisi {
  id: string;
  seviye: 'KRITIK' | 'UYARI' | 'BILGI';
  kategori: string;
  baslik: string;
  aciklama: string;
  sehir?: string;
  plaka?: string;
}

interface SahadakiAracOzet {
  id: string;
  plaka: string;
  sofor_ad_soyad: string;
  kalkis_sehri: string;
  varis_sehri: string;
  durum: string;
  park_yeri?: string | null;
  atanan_rampa_adi?: string | null;
}

interface KontrolKulesiVerisi {
  ozet: {
    yoldaSayisi: number;
    sahadaSayisi: number;
    rampadaSayisi: number;
    bekleyenRandevuSayisi: number;
    bekleyenSurucuSayisi: number;
    acikIhlalSayisi?: number;
  };
  terminaller: TerminalOzeti[];
  yoldakiAraclar: YoldakiHaritaAraci[];
  sahadakiVeRampadakiAraclar: SahadakiAracOzet[];
  koridorlar: Array<{
    anahtar: string;
    hatAdi: string;
    mesafeKm: number;
    sureDk: number;
    noktalar: [number, number][];
  }>;
  darbogazUyarilari: DarbogazUyarisi[];
  guncellemeZamani: string;
}

interface SeferKaydi {
  id: string;
  tir_id?: string | null;
  plaka: string;
  kalkis_sehri: string;
  varis_sehri: string;
  randevu_tarihi: string;
  randevu_saati: string;
  sofor_ad_soyad: string;
  sofor_telefon: string;
  durum: string;
  is_gecikme?: boolean;
  gecikme_suresi?: number | null;
  kiosk_giris_saati?: string | null;
  cikis_zamani?: string | null;
  islem_bitis_zamani?: string | null;
  olusturulma_tarihi: string;
  qr_kod?: string | null;
  giris_turu?: string | null;
  atanan_rampa_adi?: string | null;
  rampa_cagri_zamani?: string | null;
  cagri_durumu?: string | null;
  irsaliye_no?: string | null;
  yuk_cinsi?: string | null;
  tonaj_kg?: number | null;
  palet_sayisi?: number | null;
  muhur_no?: string | null;
  sofor_imzasi?: string | null;
  irsaliye_tarihi?: string | null;
  irsaliye_durumu?: string | null;
  park_yeri?: string | null;
  park_giris_zamani?: string | null;
  imza_mevcut?: boolean;
  parkSuresiSn?: number | null;
  rampaSuresiSn?: number | null;
  toplamSahaSuresiSn?: number | null;
}

interface SeferOzet {
  toplam: number;
  aktif: number;
  tamamlanan: number;
  iptal: number;
  imzaliIrsaliyeSayisi: number;
  toplamTonajKg: number;
}

interface IhlalKaydi {
  id: string;
  randevu_id?: string | null;
  plaka: string;
  ihlal_tipi: string;
  aciklama?: string | null;
  tarih: string;
  sehir: string;
  seviye: 'DUSUK' | 'ORTA' | 'KRITIK';
  ceza_puani: number;
  durum: 'ACIK' | 'ITIRAZ_EDILDI' | 'COZULDU' | 'IPTAL';
  kaynak: string;
  cozum_notu?: string | null;
  cozulme_tarihi?: string | null;
  itiraz_nedeni?: string | null;
  itiraz_tarihi?: string | null;
  itiraz_sonucu?: 'BEKLEMEDE' | 'KABUL' | 'RED' | null;
  surucu_id?: string | null;
  surucu_kullanici_adi?: string | null;
  surucu_onay_durumu?: string | null;
}

interface PlakaRiskOzeti {
  temiz_plaka: string;
  plaka: string;
  toplam_ihlal: number;
  acik_ihlal: number;
  kritik_ihlal: number;
  acik_ceza_puani: number;
  toplam_ceza_puani: number;
  son_ihlal_tarihi: string;
  surucu_id?: string | null;
  surucu_kullanici_adi?: string | null;
  surucu_onay_durumu?: string | null;
  surucu_sehir?: string | null;
  riskSeviyesi: 'NORMAL' | 'DIKKAT' | 'YUKSEK';
}

interface IhlalOzet {
  toplamIhlal: number;
  acikIhlal: number;
  itirazBekleyen?: number;
  kritikIhlal: number;
  cozulmusIhlal: number;
  riskliPlakaSayisi: number;
}

interface YoneticiDuyurusu {
  id: string;
  baslik: string;
  mesaj: string;
  tip: string;
  hedef: string;
  alici_sayisi: number;
  okunma_sayisi: number;
  tarih: string;
}

interface PersonelKaydi {
  id: string;
  kullanici_adi: string;
  rol: 'OPERATOR' | 'KIOSK';
  sehir: 'ISTANBUL' | 'ANKARA' | 'IZMIR';
  onay_durumu: 'ONAYLANDI' | 'REDDEDILDI';
  olusturulma_tarihi: string;
}

const IHLAL_SABLONLARI = [
  { tip: 'Saha İçi Hız Limiti Aşımı (20 km/s)', seviye: 'KRITIK' as const, puan: 35 },
  { tip: 'KKD / Takoz & Güvenlik İhlali', seviye: 'ORTA' as const, puan: 25 },
  { tip: 'Mühür / Tonaj Beyan Uyuşmazlığı', seviye: 'KRITIK' as const, puan: 45 },
  { tip: 'Tampon Park / Rampa İşgal İhlali', seviye: 'ORTA' as const, puan: 20 },
  { tip: 'İmzasız İrsaliye Geçiş Girişimi', seviye: 'KRITIK' as const, puan: 35 },
  { tip: 'Kalkış Gecikme İhlali', seviye: 'ORTA' as const, puan: 15 },
];

const SEVIYE_STILLERI: Record<string, { etiket: string; sinif: string }> = {
  KRITIK: { etiket: 'Kritik', sinif: 'bg-red-50 text-red-700 border-red-200' },
  ORTA: { etiket: 'Orta', sinif: 'bg-amber-50 text-amber-800 border-amber-200' },
  DUSUK: { etiket: 'Düşük', sinif: 'bg-slate-100 text-slate-700 border-slate-200' },
};

const IHLAL_DURUM_STILLERI: Record<string, { etiket: string; sinif: string }> = {
  ACIK: { etiket: 'Açık', sinif: 'bg-red-50 text-red-700 border-red-200' },
  ITIRAZ_EDILDI: { etiket: 'İtiraz İnceleniyor', sinif: 'bg-amber-50 text-amber-800 border-amber-200' },
  COZULDU: { etiket: 'Çözüldü', sinif: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  IPTAL: { etiket: 'İptal / Af', sinif: 'bg-slate-100 text-slate-500 border-slate-200' },
};

const DURUM_STILLERI: Record<string, { etiket: string; sinif: string }> = {
  BEKLEMEDE: { etiket: 'Randevu Bekliyor', sinif: 'bg-slate-100 text-slate-700 border-slate-200' },
  SAHADA: { etiket: 'Tampon Parkta', sinif: 'bg-amber-50 text-amber-800 border-amber-200' },
  OPERASYONDA: { etiket: 'Rampada İşlemde', sinif: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  YOLDA: { etiket: 'Yolda (Sevk)', sinif: 'bg-blue-50 text-blue-700 border-blue-200' },
  TAMAMLANDI: { etiket: 'Tamamlandı', sinif: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  IPTAL: { etiket: 'İptal', sinif: 'bg-red-50 text-red-700 border-red-200' },
};

function sureBicimle(sn?: number | null): string {
  if (sn == null) return '-';
  if (sn < 60) return `${sn} sn`;
  if (sn < 3600) return `${Math.round(sn / 60)} dk`;
  const saat = Math.floor(sn / 3600);
  const dk = Math.round((sn % 3600) / 60);
  return `${saat} sa ${dk} dk`;
}

function tarihBicimle(deger?: string | null): string {
  if (!deger) return '-';
  return new Date(deger).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });
}

export default function YoneticiPaneli({ kullanici, onCikis }: YoneticiPaneliProps) {
  // Üst Modül Sekmesi
  const [anaSekme, setAnaSekme] = useState<'kontrol' | 'yuk' | 'seferler' | 'ihlal' | 'filo'>('kontrol');

  // Modül 6: Yük Havuzu & Sefer Atama State'leri
  const [yukler, setYukler] = useState<Array<{
    id: string;
    musteri_adi: string;
    kalkis_sehri: string;
    varis_sehri: string;
    yuk_cinsi: string;
    tonaj_kg: number;
    palet_sayisi: number;
    navlun_tl: number;
    oncelik: 'NORMAL' | 'ACIL';
    notlar?: string | null;
    durum: 'HAVUZDA' | 'ATANDI' | 'YOLDA' | 'TESLIM_EDILDI' | 'IPTAL';
    atanan_plaka?: string | null;
    qr_kod?: string | null;
    baslangic_tarihi?: string | null;
    bitis_tarihi?: string | null;
    olusturulma_tarihi: string;
  }>>([]);
  const [yukOzet, setYukOzet] = useState({ havuzda: 0, atandi: 0, yolda: 0, teslim: 0, toplamNavlun: 0 });
  const [musaitSuruculer, setMusaitSuruculer] = useState<Array<{ id: string; kullanici_adi: string; plaka: string; sehir: string; aktif_sefer_var: boolean }>>([]);
  const [yukYukleniyor, setYukYukleniyor] = useState(false);
  const [yeniYukModalAcik, setYeniYukModalAcik] = useState(false);
  const [yeniYukForm, setYeniYukForm] = useState({
    musteriAdi: '',
    kalkisSehri: 'ISTANBUL',
    varisSehri: 'ANKARA',
    yukCinsi: '',
    tonajKg: '20000',
    paletSayisi: '28',
    navlunTl: '24500',
    oncelik: 'NORMAL',
    notlar: '',
    baslangicTarihi: new Date().toISOString().split('T')[0],
    bitisTarihi: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    hedefPlaka: '',
    randevuTarihi: new Date().toISOString().split('T')[0],
    randevuSaati: '10:00',
  });
  const [yukAtaModalId, setYukAtaModalId] = useState<string | null>(null);
  const [yukAtaForm, setYukAtaForm] = useState({
    hedefPlaka: '',
    randevuTarihi: new Date().toISOString().split('T')[0],
    randevuSaati: '10:00',
  });

  // Modül 1: Kontrol Kulesi State'leri
  const [kontrolKulesi, setKontrolKulesi] = useState<KontrolKulesiVerisi | null>(null);
  const [secilenHaritaArac, setSecilenHaritaArac] = useState<YoldakiHaritaAraci | null>(null);
  const [odakliSehir, setOdakliSehir] = useState<string | null>(null);

  // Modül 2: Seferler & e-İrsaliye Arşivi State'leri
  const [seferler, setSeferler] = useState<SeferKaydi[]>([]);
  const [seferOzet, setSeferOzet] = useState<SeferOzet>({
    toplam: 0,
    aktif: 0,
    tamamlanan: 0,
    iptal: 0,
    imzaliIrsaliyeSayisi: 0,
    toplamTonajKg: 0,
  });
  const [seferYukleniyor, setSeferYukleniyor] = useState(false);
  const [seferDurumFiltre, setSeferDurumFiltre] = useState('TUMU');
  const [seferSehirFiltre, setSeferSehirFiltre] = useState('TUMU');
  const [seferDonemFiltre, setSeferDonemFiltre] = useState('tumu');
  const [seferArama, setSeferArama] = useState('');
  const [secilenSeferDetay, setSecilenSeferDetay] = useState<SeferKaydi | null>(null);
  const [detayYukleniyor, setDetayYukleniyor] = useState(false);

  // Modül 4: İhlal Denetimi & Filo Duyuruları State'leri
  const [ihlaller, setIhlaller] = useState<IhlalKaydi[]>([]);
  const [plakaSicili, setPlakaSicili] = useState<PlakaRiskOzeti[]>([]);
  const [ihlalOzet, setIhlalOzet] = useState<IhlalOzet>({
    toplamIhlal: 0,
    acikIhlal: 0,
    kritikIhlal: 0,
    cozulmusIhlal: 0,
    riskliPlakaSayisi: 0,
  });
  const [ihlalYukleniyor, setIhlalYukleniyor] = useState(false);
  const [ihlalDurumFiltre, setIhlalDurumFiltre] = useState('TUMU');
  const [ihlalSeviyeFiltre, setIhlalSeviyeFiltre] = useState('TUMU');
  const [ihlalSehirFiltre, setIhlalSehirFiltre] = useState('TUMU');
  const [itirazKararModalIhlal, setItirazKararModalIhlal] = useState<IhlalKaydi | null>(null);
  const [itirazKararNotu, setItirazKararNotu] = useState('');
  const [ihlalArama, setIhlalArama] = useState('');
  const [yeniIhlalModalAcik, setYeniIhlalModalAcik] = useState(false);
  const [yeniIhlalForm, setYeniIhlalForm] = useState({
    plaka: '',
    ihlalTipi: IHLAL_SABLONLARI[0].tip,
    sehir: 'ISTANBUL',
    seviye: 'KRITIK' as 'DUSUK' | 'ORTA' | 'KRITIK',
    cezaPuani: 35,
    aciklama: '',
    bildirimGonder: true,
  });
  const [duyurular, setDuyurular] = useState<YoneticiDuyurusu[]>([]);
  const [duyuruForm, setDuyuruForm] = useState({
    hedefTipi: 'TUMU' as 'TUMU' | 'SEHIR' | 'PLAKA',
    hedefDeger: 'ISTANBUL',
    oncelik: 'BILGI' as 'BILGI' | 'ACIL',
    baslik: '',
    mesaj: '',
  });
  const [duyuruGonderiliyor, setDuyuruGonderiliyor] = useState(false);

  // Mevcut Filo Onay Masası State'leri
  const [bekleyenler, setBekleyenler] = useState<SurucuKaydi[]>([]);
  const [onaylananlar, setOnaylananlar] = useState<SurucuKaydi[]>([]);
  const [reddedilenler, setReddedilenler] = useState<SurucuKaydi[]>([]);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [islemYapiliyorId, setIslemYapiliyorId] = useState<string | null>(null);
  const [bildirim, setBildirim] = useState<{ tur: 'basari' | 'hata'; mesaj: string } | null>(null);
  const [aktifFiloSekme, setAktifFiloSekme] = useState<'bekleyen' | 'onayli' | 'red' | 'personel'>('bekleyen');

  // Modül 5: Terminal Personeli Yönetimi State'leri
  const [personeller, setPersoneller] = useState<PersonelKaydi[]>([]);
  const [personelSehirFiltre, setPersonelSehirFiltre] = useState('TUMU');
  const [personelRolFiltre, setPersonelRolFiltre] = useState('TUMU');
  const [yeniPersonelModalAcik, setYeniPersonelModalAcik] = useState(false);
  const [yeniPersonelForm, setYeniPersonelForm] = useState({
    kullaniciAdi: '',
    rol: 'OPERATOR' as 'OPERATOR' | 'KIOSK',
    sehir: 'ISTANBUL' as 'ISTANBUL' | 'ANKARA' | 'IZMIR',
    sifre: '',
  });
  const [sifreModalPersonel, setSifreModalPersonel] = useState<PersonelKaydi | null>(null);
  const [yeniPersonelSifre, setYeniPersonelSifre] = useState('');

  // Leaflet Harita Ref'leri & Canlı GPS Simülasyonu
  const haritaKapsayiciRef = useRef<HTMLDivElement | null>(null);
  const haritaRef = useRef<L.Map | null>(null);
  const katmanGrubuRef = useRef<L.LayerGroup | null>(null);
  const [gpsSimulasyonAktif, setGpsSimulasyonAktif] = useState(false);
  const [simulasyonHizi, setSimulasyonHizi] = useState<30 | 60 | 120>(60);

  // Verileri Paralel Çek (Kontrol Kulesi + Sürücü Listesi + Terminal Personeli)
  const verileriGetir = async (sessiz: boolean = false) => {
    try {
      if (!sessiz) setYukleniyor(true);
      const [kuleRes, surucuRes, personelRes] = await Promise.all([
        authFetch('/api/admin/kontrol-kulesi'),
        authFetch('/api/admin/suruculer'),
        authFetch('/api/admin/personel'),
      ]);

      const [kuleData, surucuData, personelData] = await Promise.all([
        kuleRes.json(),
        surucuRes.json(),
        personelRes.json(),
      ]);

      if (kuleData.basarili) {
        setKontrolKulesi(kuleData);
        setSecilenHaritaArac((onceki) => {
          if (!onceki) return null;
          return (kuleData.yoldakiAraclar || []).find((a: YoldakiHaritaAraci) => a.id === onceki.id) || null;
        });
      }

      if (surucuData.basarili) {
        setBekleyenler(surucuData.bekleyenler || []);
        setOnaylananlar(surucuData.onaylananlar || []);
        setReddedilenler(surucuData.reddedilenler || []);
      }

      if (personelData.basarili) {
        setPersoneller(personelData.personeller || []);
      }
    } catch (err: any) {
      console.error('Yönetici veri getirme hatası:', err);
    } finally {
      if (!sessiz) setYukleniyor(false);
    }
  };

  useEffect(() => {
    verileriGetir(false);
    const interval = setInterval(() => verileriGetir(true), 10000);
    return () => clearInterval(interval);
  }, []);

  // Modül 2: Sefer Arşivini Getir
  const seferleriGetir = async (sessiz: boolean = false) => {
    try {
      if (!sessiz) setSeferYukleniyor(true);
      const q = new URLSearchParams({
        durum: seferDurumFiltre,
        sehir: seferSehirFiltre,
        donem: seferDonemFiltre,
        arama: seferArama.trim(),
      });
      const res = await authFetch(`/api/admin/seferler?${q.toString()}`);
      const data = await res.json();
      if (data.basarili) {
        setSeferler(data.seferler || []);
        if (data.ozet) setSeferOzet(data.ozet);
      }
    } catch (err) {
      console.error('Sefer arşivi getirme hatası:', err);
    } finally {
      if (!sessiz) setSeferYukleniyor(false);
    }
  };

  useEffect(() => {
    if (anaSekme === 'seferler') {
      seferleriGetir(false);
    }
  }, [anaSekme, seferDurumFiltre, seferSehirFiltre, seferDonemFiltre, seferArama]);

  // Modül 4: İhlal Sicili & Duyuru Geçmişi Getir
  const ihlalleriGetir = async (sessiz: boolean = false) => {
    try {
      if (!sessiz) setIhlalYukleniyor(true);
      const q = new URLSearchParams({
        durum: ihlalDurumFiltre,
        seviye: ihlalSeviyeFiltre,
        sehir: ihlalSehirFiltre,
        arama: ihlalArama.trim(),
      });
      const [ihlalRes, duyuruRes] = await Promise.all([
        authFetch(`/api/admin/ihlal-denetimi?${q.toString()}`),
        authFetch('/api/admin/duyurular'),
      ]);
      const [ihlalData, duyuruData] = await Promise.all([ihlalRes.json(), duyuruRes.json()]);
      if (ihlalData.basarili) {
        setIhlaller(ihlalData.ihlaller || []);
        setPlakaSicili(ihlalData.plakaSicili || []);
        if (ihlalData.ozet) setIhlalOzet(ihlalData.ozet);
      }
      if (duyuruData.basarili) {
        setDuyurular(duyuruData.duyurular || []);
      }
    } catch (err) {
      console.error('İhlal denetim verileri alınamadı:', err);
    } finally {
      if (!sessiz) setIhlalYukleniyor(false);
    }
  };

  useEffect(() => {
    if (anaSekme === 'ihlal') {
      ihlalleriGetir(false);
    }
  }, [anaSekme, ihlalDurumFiltre, ihlalSeviyeFiltre, ihlalSehirFiltre, ihlalArama]);

  // Modül 6: Yük Havuzu Verilerini Çek
  const yukHavuzunuGetir = async (sessiz: boolean = false) => {
    if (!sessiz) setYukYukleniyor(true);
    try {
      const res = await authFetch('/api/admin/yuk-havuzu');
      const data = await res.json();
      if (data.basarili) {
        setYukler(data.yukler || []);
        setYukOzet(data.ozet || { havuzda: 0, atandi: 0, yolda: 0, teslim: 0, toplamNavlun: 0 });
        setMusaitSuruculer(data.suruculer || []);
      }
    } catch (err) {
      console.error('Yük havuzu alınamadı:', err);
    } finally {
      if (!sessiz) setYukYukleniyor(false);
    }
  };

  useEffect(() => {
    yukHavuzunuGetir(true);
  }, []);

  useEffect(() => {
    if (anaSekme === 'yuk') {
      yukHavuzunuGetir(false);
    }
  }, [anaSekme]);

  const handleYukOlustur = async (e: React.FormEvent) => {
    e.preventDefault();
    setBildirim(null);
    try {
      const res = await authFetch('/api/admin/yuk-olustur', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(yeniYukForm),
      });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: data.mesaj });
        setYeniYukModalAcik(false);
        setYeniYukForm({
          musteriAdi: '',
          kalkisSehri: 'ISTANBUL',
          varisSehri: 'ANKARA',
          yukCinsi: '',
          tonajKg: '20000',
          paletSayisi: '28',
          navlunTl: '24500',
          oncelik: 'NORMAL',
          notlar: '',
          baslangicTarihi: new Date().toISOString().split('T')[0],
          bitisTarihi: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
          hedefPlaka: '',
          randevuTarihi: new Date().toISOString().split('T')[0],
          randevuSaati: '10:00',
        });
        await Promise.all([yukHavuzunuGetir(true), verileriGetir(true)]);
      } else {
        setBildirim({ tur: 'hata', mesaj: data.mesaj || 'Yük oluşturulamadı.' });
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'Bağlantı hatası oluştu.' });
    }
  };

  const handleYukAta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!yukAtaModalId || !yukAtaForm.hedefPlaka) return;
    setBildirim(null);
    try {
      const res = await authFetch(`/api/admin/yuk-ata/${yukAtaModalId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(yukAtaForm),
      });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: data.mesaj });
        setYukAtaModalId(null);
        await Promise.all([yukHavuzunuGetir(true), verileriGetir(true)]);
      } else {
        setBildirim({ tur: 'hata', mesaj: data.mesaj || 'Yük atanamadı.' });
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'Atama sırasında bağlantı hatası oluştu.' });
    }
  };

  const handleYukIptal = async (id: string) => {
    setIslemYapiliyorId(id);
    setBildirim(null);
    try {
      const res = await authFetch(`/api/admin/yuk-iptal/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: data.mesaj });
        await Promise.all([yukHavuzunuGetir(true), verileriGetir(true)]);
      } else {
        setBildirim({ tur: 'hata', mesaj: data.mesaj || 'Yük iptal edilemedi.' });
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'Bağlantı hatası oluştu.' });
    } finally {
      setIslemYapiliyorId(null);
    }
  };

  const handleIhlalEkle = async (e: React.FormEvent) => {
    e.preventDefault();
    setBildirim(null);
    try {
      const res = await authFetch('/api/admin/ihlal-ekle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(yeniIhlalForm),
      });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: data.mesaj });
        setYeniIhlalModalAcik(false);
        setYeniIhlalForm((onceki) => ({ ...onceki, plaka: '', aciklama: '' }));
        await Promise.all([ihlalleriGetir(true), verileriGetir(true)]);
      } else {
        setBildirim({ tur: 'hata', mesaj: data.mesaj || 'İhlal tutanağı eklenemedi.' });
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'İhlal kaydı sırasında sunucu hatası oluştu.' });
    }
  };

  const handleIhlalDurum = async (id: string, durum: 'ACIK' | 'COZULDU' | 'IPTAL', cozumNotu?: string) => {
    setIslemYapiliyorId(id);
    setBildirim(null);
    try {
      const res = await authFetch(`/api/admin/ihlal-durum/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ durum, cozumNotu }),
      });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: data.mesaj });
        await Promise.all([ihlalleriGetir(true), verileriGetir(true)]);
      } else {
        setBildirim({ tur: 'hata', mesaj: data.mesaj || 'Durum güncellenemedi.' });
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'Durum güncellenirken bağlantı hatası oluştu.' });
    } finally {
      setIslemYapiliyorId(null);
    }
  };

  const handleItirazKarar = async (karar: 'KABUL' | 'RED') => {
    if (!itirazKararModalIhlal) return;
    setIslemYapiliyorId(itirazKararModalIhlal.id);
    setBildirim(null);
    try {
      const res = await authFetch(`/api/admin/ihlal-itiraz-karar/${itirazKararModalIhlal.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ karar, kararNotu: itirazKararNotu.trim() }),
      });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: data.mesaj });
        setItirazKararModalIhlal(null);
        setItirazKararNotu('');
        await Promise.all([ihlalleriGetir(true), verileriGetir(true)]);
      } else {
        setBildirim({ tur: 'hata', mesaj: data.mesaj || 'İtiraz kararı kaydedilemedi.' });
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'İtiraz kararı sırasında bağlantı hatası oluştu.' });
    } finally {
      setIslemYapiliyorId(null);
    }
  };

  const handleDuyuruGonder = async (e: React.FormEvent) => {
    e.preventDefault();
    setDuyuruGonderiliyor(true);
    setBildirim(null);
    try {
      const gonderilecekDeger =
        duyuruForm.hedefTipi === 'SEHIR'
          ? duyuruForm.hedefDeger || 'ISTANBUL'
          : duyuruForm.hedefTipi === 'PLAKA'
          ? duyuruForm.hedefDeger
          : '';
      const res = await authFetch('/api/admin/duyuru-gonder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...duyuruForm,
          hedefDeger: gonderilecekDeger,
        }),
      });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: data.mesaj });
        setDuyuruForm((onceki) => ({ ...onceki, baslik: '', mesaj: '' }));
        await ihlalleriGetir(true);
      } else {
        setBildirim({ tur: 'hata', mesaj: data.mesaj || 'Duyuru yayınlanamadı.' });
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'Duyuru gönderilirken sunucu hatası oluştu.' });
    } finally {
      setDuyuruGonderiliyor(false);
    }
  };

  // Sefer Detay ve İmza Getir
  const seferDetayAc = async (seferId: string) => {
    setDetayYukleniyor(true);
    try {
      const res = await authFetch(`/api/admin/sefer-detay/${seferId}`);
      const data = await res.json();
      if (data.basarili && data.sefer) {
        setSecilenSeferDetay(data.sefer);
      }
    } catch (err) {
      console.error('Sefer detay hatası:', err);
    } finally {
      setDetayYukleniyor(false);
    }
  };

  // CSV İndir (Excel uyumlu UTF-8 BOM)
  const seferleriCsvIndir = () => {
    if (seferler.length === 0) return;
    const basliklar = [
      'Plaka',
      'Sofor',
      'Telefon',
      'Kalkis',
      'Varis',
      'Durum',
      'Irsaliye No',
      'Irsaliye Durumu',
      'Yuk Cinsi',
      'Tonaj (kg)',
      'Palet',
      'Muhur No',
      'Park Bekleme',
      'Rampa Suresi',
      'Kayit Tarihi',
    ];
    const satirlar = seferler.map((s) => [
      s.plaka,
      s.sofor_ad_soyad,
      s.sofor_telefon,
      s.kalkis_sehri,
      s.varis_sehri,
      DURUM_STILLERI[s.durum]?.etiket || s.durum,
      s.irsaliye_no || '-',
      s.irsaliye_durumu || '-',
      s.yuk_cinsi || '-',
      s.tonaj_kg ?? '-',
      s.palet_sayisi ?? '-',
      s.muhur_no || '-',
      sureBicimle(s.parkSuresiSn),
      sureBicimle(s.rampaSuresiSn),
      tarihBicimle(s.olusturulma_tarihi),
    ]);
    const csvMetin =
      '\uFEFF' +
      [basliklar, ...satirlar]
        .map((satir) => satir.map((hucre) => `"${String(hucre).replace(/"/g, '""')}"`).join(';'))
        .join('\n');
    const blob = new Blob([csvMetin], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lojistik-sefer-arsivi-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Resmi Sefer & Dijital e-İrsaliye Belgesini Yazdır / PDF
  const resmiBelgeYazdir = (s: SeferKaydi) => {
    const pencere = window.open('', '_blank', 'width=840,height=920');
    if (!pencere) {
      alert('Yazdırma penceresi tarayıcı tarafından engellendi. Lütfen açılır pencerelere izin verin.');
      return;
    }
    const durumEtiket = DURUM_STILLERI[s.durum]?.etiket || s.durum;
    pencere.document.write(`
      <!doctype html>
      <html lang="tr">
      <head>
        <meta charset="UTF-8" />
        <title>Sefer & e-İrsaliye Belgesi - ${s.plaka}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 32px; color: #0f172a; }
          .baslik { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; }
          .kutu { border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px; margin-bottom: 16px; }
          .izgara { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; font-size: 13px; }
          .etiket { color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700; display: block; margin-bottom: 2px; }
          .deger { font-weight: 700; font-size: 14px; }
          .imza-kutu { border: 1px dashed #94a3b8; border-radius: 10px; padding: 12px; text-align: center; background: #f8fafc; margin-top: 12px; }
          .imza-kutu img { max-height: 110px; }
          @media print { body { padding: 12px; } }
        </style>
      </head>
      <body>
        <div class="baslik">
          <div>
            <h1 style="margin:0;font-size:20px;">LOJİSTİK OS • RESMİ SEFER VE SEVK İRSALİYESİ</h1>
            <p style="margin:4px 0 0;color:#475569;font-size:12px;">Düzenleme Tarihi: ${new Date().toLocaleString('tr-TR')}</p>
          </div>
          <div style="text-align:right;">
            <div style="font-family:monospace;font-size:18px;font-weight:900;">${s.plaka}</div>
            <div style="font-size:12px;color:#475569;">${s.irsaliye_no || 'İrsaliye Kesilmemiş'}</div>
          </div>
        </div>
        <div class="kutu">
          <div class="izgara">
            <div><span class="etiket">Sürücü</span><span class="deger">${s.sofor_ad_soyad} (${s.sofor_telefon})</span></div>
            <div><span class="etiket">Durum</span><span class="deger">${durumEtiket}</span></div>
            <div><span class="etiket">Güzergah</span><span class="deger">${s.kalkis_sehri} → ${s.varis_sehri}</span></div>
            <div><span class="etiket">Randevu / QR</span><span class="deger">${s.randevu_tarihi} ${s.randevu_saati} (${s.qr_kod || '-'})</span></div>
          </div>
        </div>
        <div class="kutu">
          <div class="izgara">
            <div><span class="etiket">Yük Cinsi</span><span class="deger">${s.yuk_cinsi || '-'}</span></div>
            <div><span class="etiket">Tonaj & Palet</span><span class="deger">${s.tonaj_kg ? s.tonaj_kg.toLocaleString('tr-TR') + ' kg' : '-'} / ${s.palet_sayisi || '-'} Palet</span></div>
            <div><span class="etiket">Güvenlik Mührü</span><span class="deger">${s.muhur_no || '-'}</span></div>
            <div><span class="etiket">Rampa & Park</span><span class="deger">${s.atanan_rampa_adi || '-'} / ${s.park_yeri || 'Tamamlandı'}</span></div>
          </div>
        </div>
        <div class="kutu">
          <div class="izgara">
            <div><span class="etiket">Kiosk Kapı Girişi</span><span class="deger">${tarihBicimle(s.kiosk_giris_saati)}</span></div>
            <div><span class="etiket">Park Bekleme Süresi</span><span class="deger">${sureBicimle(s.parkSuresiSn)}</span></div>
            <div><span class="etiket">Rampa Operasyon Süresi</span><span class="deger">${sureBicimle(s.rampaSuresiSn)}</span></div>
            <div><span class="etiket">Çıkış / Bitiş</span><span class="deger">${tarihBicimle(s.islem_bitis_zamani || s.cikis_zamani)}</span></div>
          </div>
        </div>
        <div class="kutu">
          <span class="etiket">Sürücü Dijital e-İmza Doğrulaması (${s.irsaliye_durumu || 'YOK'})</span>
          <div class="imza-kutu">
            ${s.sofor_imzasi ? `<img src="${s.sofor_imzasi}" alt="Sürücü İmzası" />` : '<span style="color:#94a3b8;font-size:12px;">Dijital imza kaydı bulunmuyor.</span>'}
          </div>
        </div>
        <script>window.onload = () => { window.print(); };</script>
      </body>
      </html>
    `);
    pencere.document.close();
  };

  // Leaflet Haritayı Başlat ve Temizle
  useEffect(() => {
    if (anaSekme !== 'kontrol') {
      if (haritaRef.current) {
        haritaRef.current.remove();
        haritaRef.current = null;
        katmanGrubuRef.current = null;
      }
      return;
    }

    const kapsayici = haritaKapsayiciRef.current;
    if (!kapsayici || haritaRef.current) return;

    const harita = L.map(kapsayici, {
      center: [39.55, 29.95],
      zoom: 6,
      zoomControl: true,
    });

    // OpenStreetMap harita karoları
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    }).addTo(harita);

    const katman = L.layerGroup().addTo(harita);
    haritaRef.current = harita;
    katmanGrubuRef.current = katman;

    // İlk yerleşim ve olası CSS animasyonları sonrası boyutları zorunlu yenile
    const timer1 = setTimeout(() => harita.invalidateSize(), 120);
    const timer2 = setTimeout(() => harita.invalidateSize(), 450);

    const resizeObserver = new ResizeObserver(() => {
      harita.invalidateSize();
    });
    resizeObserver.observe(kapsayici);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      resizeObserver.disconnect();
      harita.remove();
      haritaRef.current = null;
      katmanGrubuRef.current = null;
    };
  }, [anaSekme]);

  // Canlı GPS Simülasyonu (Veritabanına gerçek otoyol koordinatı yazar)
  useEffect(() => {
    if (!gpsSimulasyonAktif || anaSekme !== 'kontrol') return;
    let aktif = true;
    const adimAt = async () => {
      try {
        await authFetch('/api/admin/gps-simulasyon', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ islem: 'ILERLET', hizCarpani: simulasyonHizi }),
        });
        if (aktif) {
          await verileriGetir(true);
        }
      } catch (err) {
        console.error('GPS simülasyon adımı hatası:', err);
      }
    };
    adimAt();
    const timer = setInterval(adimAt, 2500);
    return () => {
      aktif = false;
      clearInterval(timer);
    };
  }, [gpsSimulasyonAktif, simulasyonHizi, anaSekme]);

  const handleGpsSimulasyonSifirla = async () => {
    setGpsSimulasyonAktif(false);
    try {
      const res = await authFetch('/api/admin/gps-simulasyon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ islem: 'SIFIRLA' }),
      });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: data.mesaj });
        await verileriGetir(true);
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'GPS konumları sıfırlanamadı.' });
    }
  };

  // Harita Katmanlarını Güncelle (Koridorlar + Terminaller + Canlı Araçlar)
  useEffect(() => {
    if (anaSekme !== 'kontrol' || !haritaRef.current || !katmanGrubuRef.current || !kontrolKulesi) return;

    const katman = katmanGrubuRef.current;
    katman.clearLayers();

    // 1. Otoyol Koridor Çizgileri (Gerçek OSRM Geometrisi)
    kontrolKulesi.koridorlar.forEach((koridor) => {
      L.polyline(koridor.noktalar, {
        color: '#94a3b8',
        weight: 2.5,
        opacity: secilenHaritaArac ? 0.3 : 0.65,
        dashArray: '6, 6',
      }).addTo(katman);
    });

    // 1.B Seçili Aracın Kat Edilen (Dolu) ve Kalan (Kesikli) Rotasını Vurgula
    if (secilenHaritaArac?.tamamlananNoktalar && secilenHaritaArac.tamamlananNoktalar.length > 1) {
      L.polyline(secilenHaritaArac.tamamlananNoktalar, {
        color: secilenHaritaArac.isGecikme ? '#ef4444' : '#10b981',
        weight: 4.5,
        opacity: 0.9,
      }).addTo(katman);
    }
    if (secilenHaritaArac?.kalanNoktalar && secilenHaritaArac.kalanNoktalar.length > 1) {
      L.polyline(secilenHaritaArac.kalanNoktalar, {
        color: '#2563eb',
        weight: 3.5,
        opacity: 0.85,
        dashArray: '8, 6',
      }).addTo(katman);
    }

    // 2. 3 Ana Terminal Noktası
    kontrolKulesi.terminaller.forEach((t) => {
      const yogunMu = t.parkDolu >= 8 || t.dolulukOrani >= 75;
      const terminalIcon = L.divIcon({
        className: 'bg-transparent border-0',
        iconSize: [120, 44],
        iconAnchor: [60, 22],
        html: `
          <div style="display:flex;align-items:center;gap:6px;background:rgba(255,255,255,0.96);border:1.5px solid ${
            yogunMu ? '#f59e0b' : '#cbd5e1'
          };border-radius:9999px;padding:4px 10px;box-shadow:0 4px 14px rgba(15,23,42,0.12);font-family:system-ui,-apple-system,sans-serif;white-space:nowrap;cursor:pointer;">
            <span style="width:8px;height:8px;border-radius:9999px;background:${
              yogunMu ? '#f59e0b' : '#10b981'
            };display:inline-block;"></span>
            <span style="font-size:11px;font-weight:800;color:#0f172a;">${t.kod}</span>
            <span style="font-size:10px;font-weight:600;color:#64748b;">P:${t.parkDolu}/10 • R:${t.doluRampa}/${t.toplamRampa}</span>
          </div>
        `,
      });

      const marker = L.marker([t.enlem, t.boylam], { icon: terminalIcon }).addTo(katman);
      marker.on('click', () => {
        setOdakliSehir(t.sehir);
        setSecilenHaritaArac(null);
        haritaRef.current?.flyTo([t.enlem, t.boylam], 9, { duration: 0.7 });
      });
    });

    // 3. Yoldaki Araç Yönlü GPS Pinleri
    kontrolKulesi.yoldakiAraclar.forEach((arac) => {
      const seciliMi = secilenHaritaArac?.id === arac.id;
      const gercekGps = arac.konumKaynagi === 'CIHAZ_GPS';
      const renk = arac.isGecikme ? '#dc2626' : gercekGps ? '#059669' : '#2563eb';
      const aci = arac.yonAcisi ?? 0;

      const aracIcon = L.divIcon({
        className: 'bg-transparent border-0',
        iconSize: [130, 44],
        iconAnchor: [16, 22],
        html: `
          <div style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
            <div style="position:relative;width:30px;height:30px;border-radius:9999px;background:${renk};border:2.5px solid #ffffff;box-shadow:0 4px 14px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" style="transform:rotate(${aci}deg);transition:transform 0.4s ease;">
                <path d="M12 2L19 20L12 16L5 20L12 2Z" fill="#ffffff"/>
              </svg>
              ${gercekGps || arac.isGecikme ? `<span style="position:absolute;top:-2px;right:-2px;width:9px;height:9px;border-radius:9999px;background:${arac.isGecikme ? '#fbbf24' : '#4ade80'};border:1.5px solid #ffffff;"></span>` : ''}
            </div>
            <div style="background:${seciliMi ? '#0f172a' : 'rgba(15,23,42,0.88)'};color:#ffffff;border:1px solid rgba(255,255,255,0.22);border-radius:10px;padding:2px 7px;box-shadow:0 4px 12px rgba(15,23,42,0.25);font-family:ui-monospace,SFMono-Regular,monospace;font-size:10px;font-weight:800;white-space:nowrap;">
              ${arac.plaka} <span style="color:#93c5fd;font-weight:700;">${arac.hizKmS || 84}km/s</span>
            </div>
          </div>
        `,
      });

      const marker = L.marker([arac.enlem, arac.boylam], { icon: aracIcon, zIndexOffset: seciliMi ? 500 : 100 }).addTo(katman);
      marker.on('click', () => {
        setSecilenHaritaArac(arac);
        setOdakliSehir(null);
        haritaRef.current?.flyTo([arac.enlem, arac.boylam], 9, { duration: 0.7 });
      });
    });
  }, [anaSekme, kontrolKulesi, secilenHaritaArac?.id]);

  // Haritayı Tüm Türkiye'ye Sıfırla
  const haritayiSifirla = () => {
    setOdakliSehir(null);
    setSecilenHaritaArac(null);
    haritaRef.current?.flyTo([39.65, 29.95], 6, { duration: 0.6 });
  };

  // Sürücüyü Onayla
  const handleOnayla = async (id: string, plaka: string) => {
    setIslemYapiliyorId(id);
    setBildirim(null);
    try {
      const res = await authFetch(`/api/admin/surucu-onayla/${id}`, { method: 'POST' });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: data.mesaj || `${plaka} başarıyla onaylandı.` });
        await Promise.all([
          verileriGetir(true),
          anaSekme === 'ihlal' ? ihlalleriGetir(true) : Promise.resolve(),
        ]);
      } else {
        setBildirim({ tur: 'hata', mesaj: data.mesaj || 'Onay işlemi başarısız oldu.' });
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'Sunucu bağlantı hatası oluştu.' });
    } finally {
      setIslemYapiliyorId(null);
    }
  };

  // Sürücüyü Reddet
  const handleReddet = async (id: string, plaka: string) => {
    setIslemYapiliyorId(id);
    setBildirim(null);
    try {
      const res = await authFetch(`/api/admin/surucu-reddet/${id}`, { method: 'POST' });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: data.mesaj || `${plaka} başvurusu reddedildi.` });
        await Promise.all([
          verileriGetir(true),
          anaSekme === 'ihlal' ? ihlalleriGetir(true) : Promise.resolve(),
        ]);
      } else {
        setBildirim({ tur: 'hata', mesaj: data.mesaj || 'Red işlemi başarısız oldu.' });
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'Sunucu bağlantı hatası oluştu.' });
    } finally {
      setIslemYapiliyorId(null);
    }
  };

  // Sürücüyü Sil
  const handleSil = async (id: string, plaka: string) => {
    if (!confirm(`${plaka} plakalı tır kaydını sistemden tamamen silmek istediğinize emin misiniz?`)) {
      return;
    }

    setIslemYapiliyorId(id);
    setBildirim(null);
    try {
      const res = await authFetch(`/api/admin/surucu-sil/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: `${plaka} kaydı sistemden silindi.` });
        await verileriGetir(true);
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'Silme işlemi sırasında hata oluştu.' });
    } finally {
      setIslemYapiliyorId(null);
    }
  };

  // Modül 5: Terminal Personel İşlemleri
  const handlePersonelEkle = async (e: React.FormEvent) => {
    e.preventDefault();
    setBildirim(null);
    try {
      const res = await authFetch('/api/admin/personel-ekle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(yeniPersonelForm),
      });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: data.mesaj });
        setYeniPersonelModalAcik(false);
        setYeniPersonelForm({ kullaniciAdi: '', rol: 'OPERATOR', sehir: 'ISTANBUL', sifre: '' });
        await verileriGetir(true);
      } else {
        setBildirim({ tur: 'hata', mesaj: data.mesaj || 'Personel hesabı oluşturulamadı.' });
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'Personel ekleme sırasında bağlantı hatası oluştu.' });
    }
  };

  const handlePersonelDurum = async (personel: PersonelKaydi) => {
    const yeniDurum = personel.onay_durumu === 'REDDEDILDI' ? 'ONAYLANDI' : 'REDDEDILDI';
    setIslemYapiliyorId(personel.id);
    setBildirim(null);
    try {
      const res = await authFetch(`/api/admin/personel-durum/${personel.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ durum: yeniDurum }),
      });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: data.mesaj });
        await verileriGetir(true);
      } else {
        setBildirim({ tur: 'hata', mesaj: data.mesaj || 'Durum güncellenemedi.' });
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'Bağlantı hatası oluştu.' });
    } finally {
      setIslemYapiliyorId(null);
    }
  };

  const handlePersonelSifreGuncelle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sifreModalPersonel) return;
    setIslemYapiliyorId(sifreModalPersonel.id);
    setBildirim(null);
    try {
      const res = await authFetch(`/api/admin/personel-sifre/${sifreModalPersonel.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ yeniSifre: yeniPersonelSifre }),
      });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: data.mesaj });
        setSifreModalPersonel(null);
        setYeniPersonelSifre('');
      } else {
        setBildirim({ tur: 'hata', mesaj: data.mesaj || 'Şifre güncellenemedi.' });
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'Şifre güncelleme sırasında hata oluştu.' });
    } finally {
      setIslemYapiliyorId(null);
    }
  };

  const handlePersonelSil = async (personel: PersonelKaydi) => {
    if (!confirm(`${personel.kullanici_adi} (${personel.rol} • ${personel.sehir}) personel hesabını sistemden tamamen silmek istediğinize emin misiniz?`)) {
      return;
    }
    setIslemYapiliyorId(personel.id);
    setBildirim(null);
    try {
      const res = await authFetch(`/api/admin/personel-sil/${personel.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.basarili) {
        setBildirim({ tur: 'basari', mesaj: data.mesaj });
        await verileriGetir(true);
      } else {
        setBildirim({ tur: 'hata', mesaj: data.mesaj || 'Personel hesabı silinemedi.' });
      }
    } catch {
      setBildirim({ tur: 'hata', mesaj: 'Silme işlemi sırasında hata oluştu.' });
    } finally {
      setIslemYapiliyorId(null);
    }
  };

  const filtrelenmisPersonel = personeller.filter((p) => {
    if (personelSehirFiltre !== 'TUMU' && p.sehir !== personelSehirFiltre) return false;
    if (personelRolFiltre !== 'TUMU' && p.rol !== personelRolFiltre) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 pb-12 select-none">

      {/* ================= ÜST BAŞLIK (HEADER) ================= */}
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-[1000] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">

          {/* Sol: Logo & Başlık */}
          <div className="flex items-center gap-3 shrink-0">
            <Logo variant="icon" size="sm" className="w-10 h-10 rounded-xl overflow-hidden shrink-0 shadow-xs" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900 tracking-tight">Lojistik OS</h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-900 text-white">
                  Yönetici Kontrol Kulesi
                </span>
              </div>
              <p className="text-xs text-slate-500 hidden sm:block">Türkiye Ağı Canlı İzleme, GPS & Filo Yönetimi</p>
            </div>
          </div>

          {/* Orta: Apple Tarzı Modül Geçişi */}
          <div className="flex items-center p-1 bg-slate-100 rounded-full border border-slate-200/70">
            <button
              type="button"
              onClick={() => setAnaSekme('kontrol')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                anaSekme === 'kontrol'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Kontrol Kulesi & Harita</span>
            </button>

            <button
              type="button"
              onClick={() => setAnaSekme('yuk')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                anaSekme === 'yuk'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Yük Havuzu</span>
              {yukOzet.havuzda > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-600 text-white font-bold">
                  {yukOzet.havuzda}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setAnaSekme('seferler')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                anaSekme === 'seferler'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Seferler & e-İrsaliye</span>
            </button>

            <button
              type="button"
              onClick={() => setAnaSekme('ihlal')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                anaSekme === 'ihlal'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>İhlal & Duyuru</span>
              {(kontrolKulesi?.ozet.acikIhlalSayisi ?? ihlalOzet.acikIhlal) > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-red-500 text-white font-bold">
                  {kontrolKulesi?.ozet.acikIhlalSayisi ?? ihlalOzet.acikIhlal}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setAnaSekme('filo')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                anaSekme === 'filo'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Filo & Personel</span>
              {bekleyenler.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-400 text-slate-900 font-bold">
                  {bekleyenler.length}
                </span>
              )}
            </button>
          </div>

          {/* Sağ Alan: Yenile, Yönetici & Çıkış */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => {
                verileriGetir(false);
                if (anaSekme === 'yuk') yukHavuzunuGetir(false);
                if (anaSekme === 'seferler') seferleriGetir(false);
                if (anaSekme === 'ihlal') ihlalleriGetir(false);
              }}
              disabled={yukleniyor || seferYukleniyor || ihlalYukleniyor}
              title="Tüm Verileri Yenile"
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition cursor-pointer"
            >
              <RotateCcw className={`w-4 h-4 ${yukleniyor || seferYukleniyor || ihlalYukleniyor ? 'animate-spin text-blue-600' : ''}`} />
            </button>

            <div className="hidden md:flex items-center gap-2 pl-2.5 border-l border-slate-200 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-slate-900">{kullanici.kullaniciAdi}</span>
            </div>

            <button
              onClick={onCikis}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-medium transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Çıkış</span>
            </button>
          </div>
        </div>
      </header>

      {/* ================= ANA İÇERİK ================= */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">

        {/* Bildirim Alanı */}
        {bildirim && (
          <div className={`p-4 rounded-2xl border text-sm font-medium flex items-center justify-between ${
            bildirim.tur === 'basari'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}>
            <div className="flex items-center gap-2">
              {bildirim.tur === 'basari' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
              )}
              <span>{bildirim.mesaj}</span>
            </div>
            <button
              onClick={() => setBildirim(null)}
              className="text-xs opacity-70 hover:opacity-100 underline cursor-pointer"
            >
              Kapat
            </button>
          </div>
        )}

        {/* ===================================================================== */}
        {/* MODÜL 1: KONTROL KULESİ & CANLI TÜRKİYE GPS HARİTASI                  */}
        {/* ===================================================================== */}
        {anaSekme === 'kontrol' && (
          <div className="space-y-6">

            {/* 1. Üst Ağ Özeti (4 Minimalist KPI Kartı) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Yoldaki Filo (GPS)</span>
                  <div className="w-7 h-7 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <Navigation className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-2xl font-bold font-mono text-slate-900">
                  {kontrolKulesi?.ozet.yoldaSayisi ?? 0}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">Şehirler arası seyir halinde</p>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Tampon Parklarda</span>
                  <div className="w-7 h-7 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <SquareParking className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-2xl font-bold font-mono text-slate-900">
                  {kontrolKulesi?.ozet.sahadaSayisi ?? 0}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">3 terminalde rampa bekliyor</p>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Aktif Rampalarda</span>
                  <div className="w-7 h-7 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Zap className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-2xl font-bold font-mono text-slate-900">
                  {kontrolKulesi?.ozet.rampadaSayisi ?? 0}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">Yükleme / boşaltma sürüyor</p>
              </div>

              <div
                onClick={() => setAnaSekme('filo')}
                className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs hover:border-slate-300 transition cursor-pointer"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Onay Bekleyen Tır</span>
                  <div className={`w-7 h-7 rounded-xl flex items-center justify-center ${
                    bekleyenler.length > 0 ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'
                  }`}>
                    <ShieldAlert className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="text-2xl font-bold font-mono text-slate-900">
                  {bekleyenler.length}
                </div>
                <p className="text-[11px] text-blue-600 font-medium mt-0.5">
                  {bekleyenler.length > 0 ? 'İncelemek için tıklayın ➔' : 'Bekleyen başvuru yok'}
                </p>
              </div>
            </div>

            {/* 2. İstisna & Darboğaz Radarı */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <Radio className={`w-4 h-4 ${
                    (kontrolKulesi?.darbogazUyarilari.length || 0) > 0 ? 'text-amber-600 animate-pulse' : 'text-emerald-600'
                  }`} />
                  <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    Darboğaz & İstisna Radarı
                  </h2>
                </div>
                <span className="text-[11px] text-slate-400">
                  {kontrolKulesi?.guncellemeZamani
                    ? `Son güncelleme: ${new Date(kontrolKulesi.guncellemeZamani).toLocaleTimeString('tr-TR')}`
                    : 'Canlı takip'}
                </span>
              </div>

              {!kontrolKulesi || kontrolKulesi.darbogazUyarilari.length === 0 ? (
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50/70 border border-emerald-200/60 px-3.5 py-2.5 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Tüm terminaller ve güzergahlar optimal akışta; kritik darboğaz veya SLA aşımı tespit edilmedi.</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {kontrolKulesi.darbogazUyarilari.map((u) => (
                    <div
                      key={u.id}
                      onClick={() => {
                        if (u.kategori === 'ONAY') setAnaSekme('filo');
                      }}
                      className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 transition ${
                        u.seviye === 'KRITIK'
                          ? 'bg-red-50/80 border-red-200 text-red-900'
                          : u.seviye === 'UYARI'
                          ? 'bg-amber-50/80 border-amber-200 text-amber-900'
                          : 'bg-blue-50/70 border-blue-200 text-blue-900'
                      } ${u.kategori === 'ONAY' ? 'cursor-pointer hover:opacity-90' : ''}`}
                    >
                      <AlertTriangle className={`w-4 h-4 shrink-0 mt-0.5 ${
                        u.seviye === 'KRITIK' ? 'text-red-600' : u.seviye === 'UYARI' ? 'text-amber-600' : 'text-blue-600'
                      }`} />
                      <div className="min-w-0">
                        <div className="font-bold truncate">{u.baslik}</div>
                        <div className="text-[11px] opacity-85 mt-0.5 leading-snug">{u.aciklama}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 3. 3 Terminal Canlı Durum Kartları (Salt-Okunur) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(kontrolKulesi?.terminaller || []).map((t) => {
                const secili = odakliSehir === t.sehir;
                return (
                  <div
                    key={t.sehir}
                    onClick={() => {
                      setOdakliSehir(t.sehir);
                      setSecilenHaritaArac(null);
                      haritaRef.current?.flyTo([t.enlem, t.boylam], 9, { duration: 0.7 });
                    }}
                    className={`bg-white rounded-2xl p-4 border transition-all cursor-pointer ${
                      secili
                        ? 'border-blue-400 ring-2 ring-blue-500/15 shadow-sm'
                        : 'border-slate-200/80 hover:border-slate-300 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-xl bg-slate-900 text-white font-mono text-xs font-bold flex items-center justify-center">
                          {t.kod}
                        </span>
                        <div>
                          <h3 className="text-xs font-bold text-slate-900">{t.ad}</h3>
                          <span className="text-[10px] text-slate-400">Haritada odaklanmak için tıkla</span>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        t.dolulukOrani >= 75
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        %{t.dolulukOrani}
                      </span>
                    </div>

                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mb-3">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          t.dolulukOrani >= 75 ? 'bg-amber-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${Math.max(t.dolulukOrani, 5)}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center text-[11px] bg-slate-50 rounded-xl p-2 border border-slate-100">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Rampa</span>
                        <span className="font-mono font-bold text-slate-900">{t.doluRampa}/{t.toplamRampa}</span>
                      </div>
                      <div className="border-x border-slate-200/80">
                        <span className="text-slate-400 block text-[10px]">Tampon Park</span>
                        <span className="font-mono font-bold text-slate-900">{t.parkDolu}/{t.parkKapasite}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Yoldan Gelen</span>
                        <span className="font-mono font-bold text-blue-600">{t.gelenYolda}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 4. Canlı Türkiye GPS Haritası + Yoldaki & Sahadaki Araçlar */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">

              {/* Sol 8 Kolon: Leaflet İnteraktif Harita */}
              <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
                <div className="px-5 py-3.5 border-b border-slate-100 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Navigation className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Canlı Türkiye GPS & Otoyol Telemetri Haritası</h3>
                      <p className="text-[11px] text-slate-400">
                        Yeşil: Canlı GPS Sinyali • Mavi: Otoyol Takibi • Kırmızı: Gecikmeli Araç
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Canlı GPS Simülasyon Kontrolü */}
                    <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80">
                      <button
                        type="button"
                        onClick={() => setGpsSimulasyonAktif((v) => !v)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer flex items-center gap-1.5 ${
                          gpsSimulasyonAktif
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${gpsSimulasyonAktif ? 'bg-white animate-pulse' : 'bg-slate-400'}`} />
                        <span>{gpsSimulasyonAktif ? 'GPS Simülasyonu Aktif' : 'GPS Simülasyonu Başlat'}</span>
                      </button>

                      <select
                        value={simulasyonHizi}
                        onChange={(e) => setSimulasyonHizi(Number(e.target.value) as 30 | 60 | 120)}
                        className="px-1.5 py-1 rounded-lg bg-transparent text-[11px] font-mono font-bold text-slate-700 outline-none cursor-pointer"
                        title="Simülasyon hız çarpanı"
                      >
                        <option value={30}>30x</option>
                        <option value={60}>60x</option>
                        <option value={120}>120x</option>
                      </select>

                      <button
                        type="button"
                        onClick={handleGpsSimulasyonSifirla}
                        title="Yoldaki araçları başlangıç noktasına sıfırla"
                        className="px-2 py-1 rounded-lg hover:bg-white text-slate-500 hover:text-slate-800 text-[10px] font-semibold transition cursor-pointer"
                      >
                        Sıfırla
                      </button>
                    </div>

                    {(odakliSehir || secilenHaritaArac) && (
                      <button
                        type="button"
                        onClick={haritayiSifirla}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        <span>Tüm Türkiye</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="relative w-full">
                  <div
                    ref={haritaKapsayiciRef}
                    style={{ width: '100%', height: '440px', minHeight: '440px' }}
                    className="bg-[#e9eff5] z-0"
                  />

                  {/* Harita Altı Seçili Araç Bilgi Kartı */}
                  {secilenHaritaArac && (
                    <div className="m-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white font-mono font-bold text-xs">
                            {secilenHaritaArac.plaka}
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            {secilenHaritaArac.kalkisSehri} → {secilenHaritaArac.varisSehri}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            secilenHaritaArac.konumKaynagi === 'CIHAZ_GPS'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}>
                            {secilenHaritaArac.konumKaynagi === 'CIHAZ_GPS' ? 'Canlı Cihaz GPS' : 'Otoyol Rota Hesabı'}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 text-[11px] text-slate-600 flex-wrap">
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3 text-slate-400" />
                            {secilenHaritaArac.soforAdSoyad}
                          </span>
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400" />
                            {secilenHaritaArac.soforTelefon}
                          </span>
                          {secilenHaritaArac.yukCinsi && (
                            <span className="flex items-center gap-1">
                              <Package className="w-3 h-3 text-slate-400" />
                              {secilenHaritaArac.yukCinsi}
                              {secilenHaritaArac.tonajKg ? ` (${secilenHaritaArac.tonajKg.toLocaleString('tr-TR')} kg)` : ''}
                            </span>
                          )}
                          {secilenHaritaArac.irsaliyeNo && (
                            <span className="flex items-center gap-1 font-mono text-slate-700">
                              <FileText className="w-3 h-3 text-slate-400" />
                              {secilenHaritaArac.irsaliyeNo}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-left sm:text-right shrink-0 space-y-0.5">
                        <div className="text-xs font-bold text-blue-700">{secilenHaritaArac.mevki}</div>
                        <div className="text-[11px] text-slate-700 font-mono font-semibold">
                          {secilenHaritaArac.hizKmS || 84} km/s • {secilenHaritaArac.katEdilenKm ?? Math.round((secilenHaritaArac.mesafeKm * secilenHaritaArac.ilerlemeYuzdesi) / 100)}/{secilenHaritaArac.mesafeKm} km (%{secilenHaritaArac.ilerlemeYuzdesi})
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          ETA: {secilenHaritaArac.tahminiVarisSaati ? new Date(secilenHaritaArac.tahminiVarisSaati).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : `~${secilenHaritaArac.kalanDakika} dk`} • {secilenHaritaArac.enlem.toFixed(4)}, {secilenHaritaArac.boylam.toFixed(4)}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Sağ 4 Kolon: Canlı Araç Akışı Listesi */}
              <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/80 shadow-xs flex flex-col overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Yoldaki & Sahadaki Tırlar</h3>
                    <p className="text-[11px] text-slate-400">Haritada görmek için araca tıklayın</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                    {(kontrolKulesi?.yoldakiAraclar.length || 0) + (kontrolKulesi?.sahadakiVeRampadakiAraclar.length || 0)} Aktif
                  </span>
                </div>

                <div className="p-3.5 space-y-2.5 overflow-y-auto max-h-[450px] flex-1">
                  {/* Yoldaki Araçlar */}
                  {(kontrolKulesi?.yoldakiAraclar || []).map((arac) => {
                    const secili = secilenHaritaArac?.id === arac.id;
                    return (
                      <div
                        key={arac.id}
                        onClick={() => {
                          setSecilenHaritaArac(arac);
                          setOdakliSehir(null);
                          haritaRef.current?.flyTo([arac.enlem, arac.boylam], 9, { duration: 0.7 });
                        }}
                        className={`p-3 rounded-2xl border transition cursor-pointer space-y-2 ${
                          secili
                            ? 'bg-blue-50/70 border-blue-300 ring-1 ring-blue-500/20'
                            : 'bg-slate-50/60 border-slate-200/70 hover:bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white font-mono text-xs font-bold">
                            {arac.plaka}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-700">
                            YOLDA • %{arac.ilerlemeYuzdesi}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-slate-700">
                            {arac.kalkisSehri} → {arac.varisSehri}
                          </span>
                          <span className="text-slate-400 font-mono">~{arac.kalanDakika} dk</span>
                        </div>

                        <div className="w-full h-1.5 bg-slate-200/70 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full transition-all"
                            style={{ width: `${arac.ilerlemeYuzdesi}%` }}
                          />
                        </div>

                        <div className="text-[10px] text-slate-500 flex items-center justify-between">
                          <span className="truncate">{arac.mevki}</span>
                          <span className="text-slate-400 shrink-0 ml-1">
                            {arac.konumKaynagi === 'CIHAZ_GPS' ? 'GPS' : 'Rota'}
                          </span>
                        </div>
                      </div>
                    );
                  })}

                  {/* Sahada / Rampada Aktif Olanlar */}
                  {(kontrolKulesi?.sahadakiVeRampadakiAraclar || []).map((arac) => (
                    <div
                      key={arac.id}
                      onClick={() => {
                        const t = kontrolKulesi?.terminaller.find(
                          (trm) => trm.sehir === (arac.durum === 'SAHADA' ? arac.varis_sehri : arac.kalkis_sehri)
                        ) || kontrolKulesi?.terminaller.find((trm) => trm.sehir === arac.varis_sehri);
                        if (t) {
                          setOdakliSehir(t.sehir);
                          setSecilenHaritaArac(null);
                          haritaRef.current?.flyTo([t.enlem, t.boylam], 9, { duration: 0.7 });
                        }
                      }}
                      className="p-3 rounded-2xl border border-slate-200/70 bg-white hover:border-slate-300 transition cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-900 font-mono text-xs font-bold border border-slate-200">
                          {arac.plaka}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          arac.durum === 'OPERASYONDA'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {arac.durum === 'OPERASYONDA'
                            ? arac.atanan_rampa_adi || 'Rampada'
                            : arac.park_yeri ? `Park ${arac.park_yeri}` : 'Sahada'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center justify-between">
                        <span>{arac.sofor_ad_soyad}</span>
                        <span className="font-mono text-[10px]">{arac.kalkis_sehri} → {arac.varis_sehri}</span>
                      </div>
                    </div>
                  ))}

                  {(kontrolKulesi?.yoldakiAraclar.length || 0) === 0 &&
                    (kontrolKulesi?.sahadakiVeRampadakiAraclar.length || 0) === 0 && (
                      <div className="py-12 text-center text-slate-400 space-y-2">
                        <Activity className="w-7 h-7 mx-auto text-slate-300" />
                        <p className="text-xs font-semibold text-slate-600">Şu anda yolda veya sahada aktif tır yok.</p>
                        <p className="text-[11px]">
                          Bir tır Kiosk'tan giriş yaptığında veya e-İrsaliye imzalayıp yola çıktığında burada canlı görünecektir.
                        </p>
                      </div>
                    )}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ===================================================================== */}
        {/* MEVCUT MODÜL: FİLO & KAYIT ONAY MASASI                                */}
        {/* ===================================================================== */}
        {anaSekme === 'filo' && (
          <div className="animate-fade-in">
            {/* METRİK VE GÜVENLİK KARTLARI */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              {/* Kart 1: Bekleyen Başvurular */}
              <div
                onClick={() => setAktifFiloSekme('bekleyen')}
                className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                  aktifFiloSekme === 'bekleyen'
                    ? 'bg-amber-50/80 border-amber-300 ring-2 ring-amber-400/20'
                    : 'bg-white border-slate-200/80 hover:border-slate-300 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Onay Bekleyen</span>
                  <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-xs">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-3xl font-black text-slate-900 tracking-tight">
                  {bekleyenler.length}
                </div>
                <p className="text-xs text-amber-700 font-medium mt-1">
                  {bekleyenler.length > 0 ? 'İnceleme bekleyen yeni tır var' : 'Bekleyen başvuru yok'}
                </p>
              </div>

              {/* Kart 2: Aktif Onaylı Filo */}
              <div
                onClick={() => setAktifFiloSekme('onayli')}
                className={`p-5 rounded-2xl border transition-all cursor-pointer ${
                  aktifFiloSekme === 'onayli'
                    ? 'bg-emerald-50/80 border-emerald-300 ring-2 ring-emerald-400/20'
                    : 'bg-white border-slate-200/80 hover:border-slate-300 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Kayıtlı & Onaylı Tırlar</span>
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
                    <Truck className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-3xl font-black text-slate-900 tracking-tight">
                  {onaylananlar.length}
                </div>
                <p className="text-xs text-emerald-700 font-medium mt-1">Sisteme giriş izni olan aktif filo</p>
              </div>

              {/* Kart 3: Güvenlik Modülleri */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Güvenlik Katmanları</span>
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">
                    <Lock className="w-4 h-4" />
                  </div>
                </div>
                <div className="space-y-1.5 mt-2 text-xs">
                  <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Yönetici Onay Modülü: Aktif</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Brute-Force Koruması (5 Deneme / 15dk)</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>RBAC & JWT Doğrulama: Devrede</span>
                  </div>
                </div>
              </div>
            </div>

            {/* TAB BUTONLARI */}
            <div className="flex items-center gap-2 mb-4 border-b border-slate-200 pb-3 flex-wrap">
              <button
                onClick={() => setAktifFiloSekme('bekleyen')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  aktifFiloSekme === 'bekleyen'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Onay Bekleyen Başvurular</span>
                {bekleyenler.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-900 font-black">
                    {bekleyenler.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setAktifFiloSekme('onayli')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  aktifFiloSekme === 'onayli'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Onaylanmış Filo ({onaylananlar.length})</span>
              </button>

              <button
                onClick={() => setAktifFiloSekme('red')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  aktifFiloSekme === 'red'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Reddedilenler ({reddedilenler.length})</span>
              </button>

              <button
                onClick={() => setAktifFiloSekme('personel')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                  aktifFiloSekme === 'personel'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Terminal Personeli ({personeller.length})</span>
              </button>
            </div>

            {/* SEKME 1: ONAY BEKLEYENLER */}
            {aktifFiloSekme === 'bekleyen' && (
              <div>
                {bekleyenler.length === 0 ? (
                  <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80">
                    <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-3">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-bold text-slate-900">Bekleyen Başvuru Bulunmuyor</h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                      Yeni bir sürücü veya tır kayıt olduğunda doğrulamak ve sisteme kabul etmek için burada listelenecektir.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {bekleyenler.map((surucu) => (
                      <div
                        key={surucu.id}
                        className="bg-white rounded-2xl border-2 border-amber-200 p-5 shadow-xs flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-start justify-between mb-3">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900 text-white font-mono font-bold text-sm tracking-wider shadow-xs">
                              <Truck className="w-4 h-4 text-amber-400" />
                              <span>{surucu.plaka || 'PLAKASIZ'}</span>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                              Onay Bekliyor
                            </span>
                          </div>

                          <div className="space-y-2 text-xs text-slate-600 mb-4 bg-slate-50/80 p-3 rounded-xl border border-slate-100">
                            <div className="flex items-center justify-between">
                              <span className="text-slate-400 flex items-center gap-1">
                                <User className="w-3.5 h-3.5" /> Kullanıcı:
                              </span>
                              <span className="font-semibold text-slate-800">{surucu.kullanici_adi}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-slate-400 flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5" /> Bağlı Terminal:
                              </span>
                              <span className="font-semibold text-slate-800">{surucu.sehir}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-slate-400 flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" /> Başvuru Tarihi:
                              </span>
                              <span className="text-slate-700">
                                {new Date(surucu.olusturulma_tarihi).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                          <button
                            onClick={() => handleOnayla(surucu.id, surucu.plaka)}
                            disabled={islemYapiliyorId === surucu.id}
                            className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Onayla</span>
                          </button>

                          <button
                            onClick={() => handleReddet(surucu.id, surucu.plaka)}
                            disabled={islemYapiliyorId === surucu.id}
                            className="py-2 px-3 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reddet</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* SEKME 2: ONAYLANMIŞ FİLO */}
            {aktifFiloSekme === 'onayli' && (
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Araç Plakası</th>
                        <th className="py-3 px-4">Kullanıcı Adı</th>
                        <th className="py-3 px-4">Bağlı Olduğu Şehir</th>
                        <th className="py-3 px-4">Kayıt Tarihi</th>
                        <th className="py-3 px-4">Durum</th>
                        <th className="py-3 px-4 text-right">İşlem</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {onaylananlar.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">{s.plaka || '-'}</td>
                          <td className="py-3 px-4 font-medium text-slate-700">{s.kullanici_adi}</td>
                          <td className="py-3 px-4 text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400" />
                              {s.sehir}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-500">
                            {new Date(s.olusturulma_tarihi).toLocaleDateString('tr-TR')}
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                              <CheckCircle2 className="w-3 h-3" /> Onaylı
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`${s.plaka} plakalı sürücünün giriş yetkisini askıya almak istediğinize emin misiniz?`)) {
                                    handleReddet(s.id, s.plaka);
                                  }
                                }}
                                disabled={islemYapiliyorId === s.id}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold transition inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                <Ban className="w-3 h-3" />
                                <span>Askıya Al</span>
                              </button>
                              <button
                                onClick={() => handleSil(s.id, s.plaka)}
                                disabled={islemYapiliyorId === s.id}
                                title="Sistemden Sil"
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SEKME 3: REDDEDİLENLER */}
            {aktifFiloSekme === 'red' && (
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                {reddedilenler.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-xs">
                    Reddedilmiş herhangi bir başvuru kaydı bulunmuyor.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider">
                        <tr>
                          <th className="py-3 px-4">Araç Plakası</th>
                          <th className="py-3 px-4">Kullanıcı Adı</th>
                          <th className="py-3 px-4">Şehir</th>
                          <th className="py-3 px-4">Durum</th>
                          <th className="py-3 px-4 text-right">Tekrar Onayla</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {reddedilenler.map((s) => (
                          <tr key={s.id} className="hover:bg-slate-50/80 transition">
                            <td className="py-3 px-4 font-mono font-bold text-slate-900">{s.plaka}</td>
                            <td className="py-3 px-4 text-slate-700">{s.kullanici_adi}</td>
                            <td className="py-3 px-4 text-slate-600">{s.sehir}</td>
                            <td className="py-3 px-4">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">
                                Reddedildi
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                onClick={() => handleOnayla(s.id, s.plaka)}
                                disabled={islemYapiliyorId === s.id}
                                className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition cursor-pointer"
                              >
                                Onayla
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* SEKME 4: TERMİNAL PERSONEL YÖNETİMİ (OPERATOR & KIOSK) */}
            {aktifFiloSekme === 'personel' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      value={personelSehirFiltre}
                      onChange={(e) => setPersonelSehirFiltre(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                    >
                      <option value="TUMU">Tüm Terminaller ({personeller.length})</option>
                      <option value="ISTANBUL">İstanbul Terminali</option>
                      <option value="ANKARA">Ankara Terminali</option>
                      <option value="IZMIR">İzmir Terminali</option>
                    </select>

                    <select
                      value={personelRolFiltre}
                      onChange={(e) => setPersonelRolFiltre(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                    >
                      <option value="TUMU">Tüm Görevler</option>
                      <option value="OPERATOR">Sadece Operatörler</option>
                      <option value="KIOSK">Sadece Kiosk Kapı</option>
                    </select>

                    <span className="text-[11px] text-slate-500 px-2">
                      {personeller.filter((p) => p.rol === 'OPERATOR').length} Operatör • {personeller.filter((p) => p.rol === 'KIOSK').length} Kiosk
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setYeniPersonelModalAcik(true)}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Yeni Personel Hesabı</span>
                  </button>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                  {filtrelenmisPersonel.length === 0 ? (
                    <div className="p-10 text-center text-slate-400 text-xs">
                      Seçilen filtrelere uygun terminal personel hesabı bulunmuyor.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                          <tr>
                            <th className="py-3.5 px-4">Kullanıcı Adı</th>
                            <th className="py-3.5 px-4">Görev / Rol</th>
                            <th className="py-3.5 px-4">Bağlı Terminal</th>
                            <th className="py-3.5 px-4">Durum</th>
                            <th className="py-3.5 px-4">Oluşturulma</th>
                            <th className="py-3.5 px-4 text-right">Hesap Yönetimi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filtrelenmisPersonel.map((p) => {
                            const pasifMi = p.onay_durumu === 'REDDEDILDI';
                            return (
                              <tr key={p.id} className="hover:bg-slate-50/80 transition">
                                <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                                  {p.kullanici_adi}
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                    p.rol === 'OPERATOR'
                                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                      : 'bg-sky-50 text-sky-700 border-sky-200'
                                  }`}>
                                    {p.rol === 'OPERATOR' ? 'Rampa Operatörü' : 'Kiosk Kapı'}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-slate-700 font-semibold">
                                  <span className="inline-flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                    {p.sehir}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                    pasifMi
                                      ? 'bg-red-50 text-red-700 border-red-200'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  }`}>
                                    {pasifMi ? 'Pasif' : 'Aktif'}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-slate-500">
                                  {new Date(p.olusturulma_tarihi).toLocaleDateString('tr-TR')}
                                </td>
                                <td className="py-3.5 px-4 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSifreModalPersonel(p);
                                        setYeniPersonelSifre('');
                                      }}
                                      disabled={islemYapiliyorId === p.id}
                                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <KeyRound className="w-3 h-3" />
                                      <span>Şifre</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handlePersonelDurum(p)}
                                      disabled={islemYapiliyorId === p.id}
                                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                                        pasifMi
                                          ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                                          : 'bg-amber-50 hover:bg-amber-100 text-amber-800'
                                      }`}
                                    >
                                      {pasifMi ? 'Aktif Et' : 'Pasife Al'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handlePersonelSil(p)}
                                      disabled={islemYapiliyorId === p.id}
                                      title="Personel Hesabını Sil"
                                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ===================================================================== */}
        {/* MODÜL 2: SEFERLER & DİJİTAL e-İRSALİYE ARŞİVİ                        */}
        {/* ===================================================================== */}
        {anaSekme === 'seferler' && (
          <div className="space-y-5 animate-fade-in">

            {/* 1. Üst Özet Kartları */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Listelenen Sefer</span>
                <div className="text-2xl font-bold font-mono text-slate-900 mt-1">{seferOzet.toplam}</div>
                <p className="text-[11px] text-slate-500 mt-0.5">{seferOzet.tamamlanan} tamamlanan • {seferOzet.iptal} iptal</p>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Aktif Devam Eden</span>
                <div className="text-2xl font-bold font-mono text-blue-600 mt-1">{seferOzet.aktif}</div>
                <p className="text-[11px] text-slate-500 mt-0.5">Yolda, parkta veya rampada</p>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">İmzalı e-İrsaliye</span>
                <div className="text-2xl font-bold font-mono text-emerald-600 mt-1">{seferOzet.imzaliIrsaliyeSayisi}</div>
                <p className="text-[11px] text-slate-500 mt-0.5">Dijital imzalı resmi sevk belgesi</p>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Taşınan Yük Hacmi</span>
                <div className="text-2xl font-bold font-mono text-slate-900 mt-1">
                  {(seferOzet.toplamTonajKg / 1000).toFixed(1)} <span className="text-sm font-sans font-semibold text-slate-500">Ton</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">{seferOzet.toplamTonajKg.toLocaleString('tr-TR')} kg toplam</p>
              </div>
            </div>

            {/* 2. Arama, Filtre ve CSV İndirme Çubuğu */}
            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={seferArama}
                  onChange={(e) => setSeferArama(e.target.value)}
                  placeholder="Plaka, sürücü adı, e-İrsaliye no veya mühür ara..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-xs text-slate-900 focus:outline-none focus:border-slate-900 transition"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={seferDurumFiltre}
                  onChange={(e) => setSeferDurumFiltre(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-slate-900 cursor-pointer"
                >
                  <option value="TUMU">Tüm Durumlar</option>
                  <option value="AKTIF">Sadece Aktifler</option>
                  <option value="YOLDA">Yolda</option>
                  <option value="SAHADA">Tampon Parkta</option>
                  <option value="OPERASYONDA">Rampada</option>
                  <option value="TAMAMLANDI">Tamamlanan</option>
                  <option value="IPTAL">İptal</option>
                </select>

                <select
                  value={seferSehirFiltre}
                  onChange={(e) => setSeferSehirFiltre(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-slate-900 cursor-pointer"
                >
                  <option value="TUMU">Tüm Terminaller</option>
                  <option value="ISTANBUL">İstanbul</option>
                  <option value="ANKARA">Ankara</option>
                  <option value="IZMIR">İzmir</option>
                </select>

                <select
                  value={seferDonemFiltre}
                  onChange={(e) => setSeferDonemFiltre(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-slate-900 cursor-pointer"
                >
                  <option value="tumu">Tüm Zamanlar</option>
                  <option value="bugun">Bugün</option>
                  <option value="7gun">Son 7 Gün</option>
                  <option value="30gun">Son 30 Gün</option>
                </select>

                <button
                  type="button"
                  onClick={seferleriCsvIndir}
                  disabled={seferler.length === 0}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Excel / CSV İndir</span>
                </button>
              </div>
            </div>

            {/* 3. Master Sefer & e-İrsaliye Tablosu */}
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
              {seferYukleniyor && seferler.length === 0 ? (
                <div className="p-12 text-center text-xs text-slate-400">Sefer arşivi yükleniyor...</div>
              ) : seferler.length === 0 ? (
                <div className="p-12 text-center text-slate-400 space-y-2">
                  <Inbox className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="text-xs font-semibold text-slate-700">Seçilen kriterlere uygun sefer kaydı bulunamadı.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/90 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="py-3.5 px-4">Plaka & Tarih</th>
                        <th className="py-3.5 px-4">Sürücü</th>
                        <th className="py-3.5 px-4">Güzergah & Konum</th>
                        <th className="py-3.5 px-4">Durum</th>
                        <th className="py-3.5 px-4">e-İrsaliye & Yük</th>
                        <th className="py-3.5 px-4">Süre Dökümü</th>
                        <th className="py-3.5 px-4 text-right">Belge / Detay</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {seferler.map((s) => {
                        const stil = DURUM_STILLERI[s.durum] || { etiket: s.durum, sinif: 'bg-slate-100 text-slate-700 border-slate-200' };
                        return (
                          <tr
                            key={s.id}
                            onClick={() => seferDetayAc(s.id)}
                            className="hover:bg-slate-50/90 transition cursor-pointer"
                          >
                            <td className="py-3.5 px-4">
                              <div className="font-mono font-bold text-slate-900 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md w-fit">
                                {s.plaka}
                              </div>
                              <div className="text-[10px] text-slate-400 mt-1">
                                {tarihBicimle(s.olusturulma_tarihi)}
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="font-semibold text-slate-800">{s.sofor_ad_soyad}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{s.sofor_telefon}</div>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="font-semibold text-slate-800">
                                {s.kalkis_sehri} → {s.varis_sehri}
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                {s.atanan_rampa_adi || (s.park_yeri ? `Park: ${s.park_yeri}` : 'Genel Hat')}
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border inline-flex items-center gap-1 ${stil.sinif}`}>
                                {stil.etiket}
                              </span>
                              {s.is_gecikme && (
                                <span className="block text-[10px] text-red-600 font-semibold mt-1">
                                  Gecikmeli {s.gecikme_suresi ? `(+${s.gecikme_suresi} dk)` : ''}
                                </span>
                              )}
                            </td>

                            <td className="py-3.5 px-4">
                              {s.irsaliye_no ? (
                                <div>
                                  <div className="font-mono font-bold text-slate-800 flex items-center gap-1">
                                    <span>{s.irsaliye_no}</span>
                                    {s.imza_mevcut && (
                                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-500 mt-0.5">
                                    {s.tonaj_kg ? `${s.tonaj_kg.toLocaleString('tr-TR')} kg` : '-'} • {s.palet_sayisi || '-'} Palet
                                  </div>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400">İrsaliye yok</span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-[11px] text-slate-600 font-mono">
                              <div>Park: {sureBicimle(s.parkSuresiSn)}</div>
                              <div>Rampa: {sureBicimle(s.rampaSuresiSn)}</div>
                            </td>

                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  seferDetayAc(s.id);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-900 text-slate-700 hover:text-white text-xs font-semibold transition inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>İncele</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* MODÜL 6: YÜK HAVUZU & DİREKT SEFER ATAMA MERKEZİ                      */}
        {/* ===================================================================== */}
        {anaSekme === 'yuk' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Havuzda Bekleyen</span>
                <div className="text-2xl font-bold font-mono text-blue-600 mt-1">{yukOzet.havuzda}</div>
                <p className="text-[11px] text-slate-500 mt-0.5">Sürücü seçimine açık yükler</p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Atandı / Yolda</span>
                <div className="text-2xl font-bold font-mono text-amber-600 mt-1">{yukOzet.atandi + yukOzet.yolda}</div>
                <p className="text-[11px] text-slate-500 mt-0.5">{yukOzet.atandi} beklemede • {yukOzet.yolda} yolda</p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Teslim Edilen</span>
                <div className="text-2xl font-bold font-mono text-emerald-600 mt-1">{yukOzet.teslim}</div>
                <p className="text-[11px] text-slate-500 mt-0.5">Tamamlanan iş emirleri</p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Toplam Navlun</span>
                <div className="text-2xl font-bold font-mono text-slate-900 mt-1">{yukOzet.toplamNavlun.toLocaleString('tr-TR')} ₺</div>
                <p className="text-[11px] text-slate-500 mt-0.5">Aktif & tamamlanan iş hacmi</p>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Yük Havuzu & Sefer Dağıtım Masası</h3>
                  <p className="text-[11px] text-slate-400">
                    Buradan açtığınız yükler sürücülerin ekranındaki Yük Havuzuna düşer veya seçtiğiniz TIR’a QR koduyla direkt atanır.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setYeniYukModalAcik(true)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Yeni Yük Emri Oluştur</span>
                </button>
              </div>

              {yukYukleniyor && yukler.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-400">Yük havuzu yükleniyor...</div>
              ) : yukler.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-400 space-y-2">
                  <Package className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="font-semibold text-slate-600">Henüz oluşturulmuş yük emri yok.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/90 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="py-3 px-4">Müşteri & Öncelik</th>
                        <th className="py-3 px-4">Güzergah</th>
                        <th className="py-3 px-4">Yük & Tonaj</th>
                        <th className="py-3 px-4">Navlun</th>
                        <th className="py-3 px-4">Atanan Plaka / QR</th>
                        <th className="py-3 px-4">Durum</th>
                        <th className="py-3 px-4 text-right">Aksiyon</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {yukler.map((y) => (
                        <tr key={y.id} className="hover:bg-slate-50/70 transition">
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">{y.musteri_adi}</div>
                            {y.notlar && (
                              <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{y.notlar}</div>
                            )}
                            {y.oncelik === 'ACIL' && (
                              <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-red-100 text-red-700">
                                ACİL SEVK
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-slate-800">{y.kalkis_sehri} → {y.varis_sehri}</div>
                            {y.baslangic_tarihi && y.bitis_tarihi && (
                              <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                                {new Date(y.baslangic_tarihi).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' })} – {new Date(y.bitis_tarihi).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' })}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-800">{y.yuk_cinsi}</div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              {y.tonaj_kg.toLocaleString('tr-TR')} kg • {y.palet_sayisi} Palet
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-900">
                            {y.navlun_tl > 0 ? `${y.navlun_tl.toLocaleString('tr-TR')} ₺` : '-'}
                          </td>
                          <td className="py-3 px-4">
                            {y.atanan_plaka ? (
                              <div>
                                <span className="font-mono font-bold text-slate-900">{y.atanan_plaka}</span>
                                {y.qr_kod && <div className="text-[10px] font-mono text-slate-400">{y.qr_kod}</div>}
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-400">Havuzda serbest</span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              y.durum === 'HAVUZDA'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : y.durum === 'ATANDI'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : y.durum === 'YOLDA'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : y.durum === 'TESLIM_EDILDI'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}>
                              {y.durum === 'HAVUZDA'
                                ? 'Havuzda'
                                : y.durum === 'ATANDI'
                                ? 'Atandı'
                                : y.durum === 'YOLDA'
                                ? 'Yolda'
                                : y.durum === 'TESLIM_EDILDI'
                                ? 'Teslim Edildi'
                                : 'İptal'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {y.durum === 'HAVUZDA' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setYukAtaModalId(y.id);
                                    setYukAtaForm({
                                      hedefPlaka: musaitSuruculer.find((s) => !s.aktif_sefer_var)?.plaka || '',
                                      randevuTarihi: new Date().toISOString().split('T')[0],
                                      randevuSaati: '10:00',
                                    });
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold cursor-pointer"
                                >
                                  Plakaya Ata
                                </button>
                              )}
                              {(y.durum === 'HAVUZDA' || y.durum === 'ATANDI') && (
                                <button
                                  type="button"
                                  disabled={islemYapiliyorId === y.id}
                                  onClick={() => handleYukIptal(y.id)}
                                  className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-semibold cursor-pointer"
                                >
                                  İptal
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* MODÜL 4: İHLAL & RİSK DENETİMİ + FİLOYA TOPLU DUYURU                 */}
        {/* ===================================================================== */}
        {anaSekme === 'ihlal' && (
          <div className="space-y-6">
            {/* 1. Üst Risk & İhlal KPI Kartları */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Açık İhlal Tutanakları</span>
                <div className="text-2xl font-bold font-mono text-red-600 mt-1">{ihlalOzet.acikIhlal}</div>
                <p className="text-[11px] text-slate-500 mt-0.5">Toplam {ihlalOzet.toplamIhlal} kayıttan aktif olanlar</p>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Kritik Seviye İhlal</span>
                <div className="text-2xl font-bold font-mono text-amber-600 mt-1">{ihlalOzet.kritikIhlal}</div>
                <p className="text-[11px] text-slate-500 mt-0.5">Yetkisiz kapı, hız veya imzasız geçiş</p>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Riskli Araç / Plaka</span>
                <div className="text-2xl font-bold font-mono text-slate-900 mt-1">{ihlalOzet.riskliPlakaSayisi}</div>
                <p className="text-[11px] text-slate-500 mt-0.5">30+ ceza puanına ulaşan araçlar</p>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Çözümlenen Kayıt</span>
                <div className="text-2xl font-bold font-mono text-emerald-600 mt-1">{ihlalOzet.cozulmusIhlal}</div>
                <p className="text-[11px] text-slate-500 mt-0.5">Kapatılan veya telafi edilenler</p>
              </div>
            </div>

            {(ihlalOzet.itirazBekleyen || 0) > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="text-xs text-amber-900">
                  <span className="font-bold">{ihlalOzet.itirazBekleyen} sürücü itirazı</span> yönetici incelemesi bekliyor. İtiraz gerekçelerini inceleyip kabul veya red kararı verebilirsiniz.
                </div>
                <button
                  type="button"
                  onClick={() => setIhlalDurumFiltre('ITIRAZ_EDILDI')}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition cursor-pointer shrink-0"
                >
                  İtirazları Filtrele
                </button>
              </div>
            )}

            {/* 2. Filoya & Şehirlere Toplu Duyuru Merkezi + Plaka Risk Karnesi */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Sol: Toplu Duyuru Gönderici & Geçmiş */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                        <Megaphone className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">Filo Duyuru & Uyarı Merkezi</h3>
                        <p className="text-[11px] text-slate-500">Sürücü bildirim ziline anlık düşer</p>
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleDuyuruGonder} className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Hedef Kitle</label>
                        <select
                          value={duyuruForm.hedefTipi}
                          onChange={(e) => setDuyuruForm((f) => ({ ...f, hedefTipi: e.target.value as any }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 outline-none"
                        >
                          <option value="TUMU">Tüm Onaylı Filo</option>
                          <option value="SEHIR">Belirli Şehir</option>
                          <option value="PLAKA">Tek Plaka</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Öncelik</label>
                        <select
                          value={duyuruForm.oncelik}
                          onChange={(e) => setDuyuruForm((f) => ({ ...f, oncelik: e.target.value as any }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 outline-none"
                        >
                          <option value="BILGI">Standart Duyuru</option>
                          <option value="ACIL">Acil Operasyon Uyarısı</option>
                        </select>
                      </div>
                    </div>

                    {duyuruForm.hedefTipi === 'SEHIR' && (
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Terminal Şehri</label>
                        <select
                          value={duyuruForm.hedefDeger}
                          onChange={(e) => setDuyuruForm((f) => ({ ...f, hedefDeger: e.target.value }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 outline-none"
                        >
                          <option value="ISTANBUL">İstanbul Terminali</option>
                          <option value="ANKARA">Ankara Terminali</option>
                          <option value="IZMIR">İzmir Terminali</option>
                        </select>
                      </div>
                    )}

                    {duyuruForm.hedefTipi === 'PLAKA' && (
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Araç Plakası</label>
                        <input
                          type="text"
                          required
                          placeholder="Örn: 34IST01"
                          list="filo-plaka-listesi"
                          value={duyuruForm.hedefDeger === 'ISTANBUL' ? '' : duyuruForm.hedefDeger}
                          onChange={(e) => setDuyuruForm((f) => ({ ...f, hedefDeger: e.target.value.toUpperCase() }))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-semibold text-slate-800 outline-none focus:border-slate-400"
                        />
                      </div>
                    )}

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Başlık</label>
                      <input
                        type="text"
                        required
                        placeholder="Örn: O-4 Bolu Tüneli Bakım Uyarısı veya KKD Denetimi"
                        value={duyuruForm.baslik}
                        onChange={(e) => setDuyuruForm((f) => ({ ...f, baslik: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 outline-none focus:border-slate-400"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Duyuru Mesajı</label>
                      <textarea
                        rows={3}
                        required
                        placeholder="Tüm sürücülere iletilecek operasyon talimatı..."
                        value={duyuruForm.mesaj}
                        onChange={(e) => setDuyuruForm((f) => ({ ...f, mesaj: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 outline-none focus:border-slate-400 resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={duyuruGonderiliyor}
                      className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{duyuruGonderiliyor ? 'Gönderiliyor...' : 'Duyuruyu Filoya Yayınla'}</span>
                    </button>
                  </form>
                </div>

                {/* Gönderilen Son Duyurular */}
                {duyurular.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Son Yayınlanan Duyurular
                    </span>
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                      {duyurular.slice(0, 5).map((d) => (
                        <div key={d.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-800 truncate">{d.baslik}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                              d.tip === 'YONETICI_ACIL' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                            }`}>
                              {d.hedef}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-400">
                            <span>{tarihBicimle(d.tarih)}</span>
                            <span className="flex items-center gap-1 font-semibold text-slate-600">
                              <CheckCheck className="w-3 h-3 text-emerald-600" />
                              {d.okunma_sayisi}/{d.alici_sayisi} okundu
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Sağ: Plaka Bazlı Risk Karnesi & Yetki Müdahalesi */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Plaka Bazlı İhlal Karnesi & Yetki Denetimi</h3>
                    <p className="text-[11px] text-slate-500">Açık ceza puanı 30+ dikkat, 60+ yüksek risk (askıya alma adayı)</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setYeniIhlalModalAcik(true)}
                    className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Yeni Tutanak Kes</span>
                  </button>
                </div>

                {plakaSicili.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    Henüz ihlal siciline işlenmiş araç bulunmuyor.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                    {plakaSicili.map((p) => {
                      const askidaMi = p.surucu_onay_durumu === 'REDDEDILDI';
                      return (
                        <div
                          key={p.temiz_plaka}
                          className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-3">
                            <div className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white font-mono font-bold text-xs shrink-0">
                              {p.plaka}
                            </div>
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-bold text-slate-900">
                                  {p.surucu_kullanici_adi || 'Kayıt Dışı / Misafir Araç'}
                                </span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                  p.riskSeviyesi === 'YUKSEK'
                                    ? 'bg-red-50 text-red-700 border-red-200'
                                    : p.riskSeviyesi === 'DIKKAT'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                }`}>
                                  {p.acik_ceza_puani} Ceza Puanı
                                </span>
                                {askidaMi && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-600 text-white">
                                    Yetki Askıda
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500">
                                {p.acik_ihlal} açık / {p.toplam_ihlal} toplam tutanak • {p.kritik_ihlal} kritik • Son: {tarihBicimle(p.son_ihlal_tarihi)}
                              </p>
                            </div>
                          </div>

                          {p.surucu_id && (
                            <div className="flex items-center gap-2 shrink-0">
                              {askidaMi ? (
                                <button
                                  type="button"
                                  disabled={islemYapiliyorId === p.surucu_id}
                                  onClick={() => handleOnayla(p.surucu_id!, p.plaka)}
                                  className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Yetkiyi Aç</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={islemYapiliyorId === p.surucu_id}
                                  onClick={() => {
                                    if (confirm(`${p.plaka} sürücüsünün terminal giriş yetkisini askıya almak istiyor musunuz?`)) {
                                      handleReddet(p.surucu_id!, p.plaka);
                                    }
                                  }}
                                  className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>Askıya Al</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* 3. Küresel İhlal Sicili Filtreleme & Tutanak Listesi */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={ihlalArama}
                      onChange={(e) => setIhlalArama(e.target.value)}
                      placeholder="Plaka, ihlal türü veya açıklama ara..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-slate-400 outline-none text-xs"
                    />
                  </div>

                  <select
                    value={ihlalDurumFiltre}
                    onChange={(e) => setIhlalDurumFiltre(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                  >
                    <option value="TUMU">Tüm Durumlar</option>
                    <option value="ITIRAZ_EDILDI">İtiraz Edilenler ({ihlalOzet.itirazBekleyen || 0})</option>
                    <option value="ACIK">Açık Tutanaklar</option>
                    <option value="COZULDU">Çözülenler</option>
                    <option value="IPTAL">İptal / Af</option>
                  </select>

                  <select
                    value={ihlalSeviyeFiltre}
                    onChange={(e) => setIhlalSeviyeFiltre(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                  >
                    <option value="TUMU">Tüm Seviyeler</option>
                    <option value="KRITIK">Kritik</option>
                    <option value="ORTA">Orta</option>
                    <option value="DUSUK">Düşük</option>
                  </select>

                  <select
                    value={ihlalSehirFiltre}
                    onChange={(e) => setIhlalSehirFiltre(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none cursor-pointer"
                  >
                    <option value="TUMU">Tüm Terminaller</option>
                    <option value="ISTANBUL">İstanbul</option>
                    <option value="ANKARA">Ankara</option>
                    <option value="IZMIR">İzmir</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto border-t border-slate-100">
                {ihlalYukleniyor && ihlaller.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-400">İhlal sicili yükleniyor...</div>
                ) : ihlaller.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-400 space-y-1.5">
                    <ShieldCheck className="w-7 h-7 mx-auto text-emerald-500" />
                    <p className="font-semibold text-slate-600">Seçilen kriterlere uygun ihlal kaydı bulunmuyor.</p>
                  </div>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/90 text-slate-500 font-bold border-b border-slate-200 uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="py-3 px-4">Plaka & Tarih</th>
                        <th className="py-3 px-4">Terminal & Kaynak</th>
                        <th className="py-3 px-4">İhlal Tipi & Seviye</th>
                        <th className="py-3 px-4">Açıklama & Çözüm Notu</th>
                        <th className="py-3 px-4">Puan</th>
                        <th className="py-3 px-4">Durum</th>
                        <th className="py-3 px-4 text-right">Aksiyon</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ihlaller.map((ihlal) => {
                        const seviyeStil = SEVIYE_STILLERI[ihlal.seviye] || SEVIYE_STILLERI.ORTA;
                        const durumStil = IHLAL_DURUM_STILLERI[ihlal.durum] || IHLAL_DURUM_STILLERI.ACIK;
                        return (
                          <tr key={ihlal.id} className="hover:bg-slate-50/70 transition">
                            <td className="py-3 px-4">
                              <div className="font-mono font-bold text-slate-900">{ihlal.plaka}</div>
                              <div className="text-[10px] text-slate-400">{tarihBicimle(ihlal.tarih)}</div>
                            </td>

                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-800">{ihlal.sehir}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{ihlal.kaynak}</div>
                            </td>

                            <td className="py-3 px-4">
                              <div className="font-semibold text-slate-900">{ihlal.ihlal_tipi}</div>
                              <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${seviyeStil.sinif}`}>
                                {seviyeStil.etiket}
                              </span>
                            </td>

                            <td className="py-3 px-4 max-w-xs">
                              <p className="text-slate-600 leading-relaxed">{ihlal.aciklama || '-'}</p>
                              {ihlal.itiraz_nedeni && (
                                <div className="mt-1.5 p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                                  <span className="font-bold text-[10px] uppercase tracking-wider text-amber-700 block">
                                    Sürücü İtirazı {ihlal.itiraz_sonucu === 'RED' ? '(Reddedildi)' : ihlal.itiraz_sonucu === 'KABUL' ? '(Kabul Edildi)' : '(Beklemede)'}
                                  </span>
                                  {ihlal.itiraz_nedeni}
                                </div>
                              )}
                              {ihlal.cozum_notu && (
                                <p className={`text-[10px] font-medium mt-1 ${ihlal.itiraz_sonucu === 'RED' ? 'text-red-700' : 'text-emerald-700'}`}>
                                  Not: {ihlal.cozum_notu}
                                </p>
                              )}
                            </td>

                            <td className="py-3 px-4 font-mono font-bold text-slate-800">
                              -{ihlal.ceza_puani}
                            </td>

                            <td className="py-3 px-4">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${durumStil.sinif}`}>
                                {durumStil.etiket}
                              </span>
                            </td>

                            <td className="py-3 px-4 text-right">
                              {ihlal.durum === 'ITIRAZ_EDILDI' ? (
                                <button
                                  type="button"
                                  disabled={islemYapiliyorId === ihlal.id}
                                  onClick={() => {
                                    setItirazKararModalIhlal(ihlal);
                                    setItirazKararNotu('');
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold transition cursor-pointer"
                                >
                                  İtirazı İncele
                                </button>
                              ) : ihlal.durum === 'ACIK' ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={islemYapiliyorId === ihlal.id}
                                    onClick={() => handleIhlalDurum(ihlal.id, 'COZULDU', 'Yönetici tarafından çözümlendi.')}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold transition cursor-pointer"
                                  >
                                    Çözüldü
                                  </button>
                                  <button
                                    type="button"
                                    disabled={islemYapiliyorId === ihlal.id}
                                    onClick={() => handleIhlalDurum(ihlal.id, 'IPTAL', 'İtiraz kabul edildi / af uygulandı.')}
                                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold transition cursor-pointer"
                                  >
                                    İptal Et
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={islemYapiliyorId === ihlal.id}
                                  onClick={() => handleIhlalDurum(ihlal.id, 'ACIK')}
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-semibold transition cursor-pointer"
                                >
                                  Yeniden Aç
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <datalist id="filo-plaka-listesi">
              {onaylananlar.map((s) => (
                <option key={s.id} value={s.plaka} />
              ))}
            </datalist>
          </div>
        )}
      </main>

      {/* ================= YENİ İHLAL TUTANAĞI MODALI ================= */}
      {yeniIhlalModalAcik && (
        <div
          onClick={() => setYeniIhlalModalAcik(false)}
          className="fixed inset-0 z-[1100] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-600" />
                <h3 className="text-sm font-bold text-slate-900">Yeni Saha / Güvenlik İhlal Tutanağı</h3>
              </div>
              <button
                type="button"
                onClick={() => setYeniIhlalModalAcik(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleIhlalEkle} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Araç Plakası</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: 34IST01"
                    list="filo-plaka-listesi"
                    value={yeniIhlalForm.plaka}
                    onChange={(e) => setYeniIhlalForm((f) => ({ ...f, plaka: e.target.value.toUpperCase() }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono font-bold text-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Terminal</label>
                  <select
                    value={yeniIhlalForm.sehir}
                    onChange={(e) => setYeniIhlalForm((f) => ({ ...f, sehir: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-800 outline-none"
                  >
                    <option value="ISTANBUL">İstanbul Terminali</option>
                    <option value="ANKARA">Ankara Terminali</option>
                    <option value="IZMIR">İzmir Terminali</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">İhlal Kategorisi</label>
                <select
                  value={yeniIhlalForm.ihlalTipi}
                  onChange={(e) => {
                    const secilen = IHLAL_SABLONLARI.find((s) => s.tip === e.target.value);
                    setYeniIhlalForm((f) => ({
                      ...f,
                      ihlalTipi: e.target.value,
                      seviye: secilen?.seviye || f.seviye,
                      cezaPuani: secilen?.puan || f.cezaPuani,
                    }));
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-800 outline-none"
                >
                  {IHLAL_SABLONLARI.map((s) => (
                    <option key={s.tip} value={s.tip}>
                      {s.tip} ({s.puan} Puan)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Risk Seviyesi</label>
                  <select
                    value={yeniIhlalForm.seviye}
                    onChange={(e) => setYeniIhlalForm((f) => ({ ...f, seviye: e.target.value as any }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-800 outline-none"
                  >
                    <option value="KRITIK">Kritik</option>
                    <option value="ORTA">Orta</option>
                    <option value="DUSUK">Düşük</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Ceza Puanı</label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={yeniIhlalForm.cezaPuani}
                    onChange={(e) => setYeniIhlalForm((f) => ({ ...f, cezaPuani: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono font-bold text-slate-800 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Olay Detayı & Tutanak Açıklaması</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Kamera, güvenlik veya rampa denetiminde tespit edilen ihlal detayı..."
                  value={yeniIhlalForm.aciklama}
                  onChange={(e) => setYeniIhlalForm((f) => ({ ...f, aciklama: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 outline-none resize-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={yeniIhlalForm.bildirimGonder}
                  onChange={(e) => setYeniIhlalForm((f) => ({ ...f, bildirimGonder: e.target.checked }))}
                  className="rounded border-slate-300"
                />
                <span>Sürücünün telefon bildirimine anlık tutanak uyarısı gönder</span>
              </label>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setYeniIhlalModalAcik(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold cursor-pointer"
                >
                  Tutanağı Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= SEFER YAŞAM DÖNGÜSÜ & e-İRSALİYE DETAY MODALI ================= */}
      {(secilenSeferDetay || detayYukleniyor) && (
        <div
          onClick={() => !detayYukleniyor && setSecilenSeferDetay(null)}
          className="fixed inset-0 z-[1100] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-3xl w-full border border-slate-200/80 shadow-2xl overflow-hidden my-auto"
          >
            {detayYukleniyor && !secilenSeferDetay ? (
              <div className="p-12 text-center text-xs text-slate-500">Sefer ve dijital imza kaydı yükleniyor...</div>
            ) : secilenSeferDetay && (
              <>
                {/* Modal Başlık */}
                <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between bg-white">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-xl bg-slate-900 text-white font-mono font-bold text-sm">
                      {secilenSeferDetay.plaka}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {secilenSeferDetay.kalkis_sehri} → {secilenSeferDetay.varis_sehri} Sefer Dosyası
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {secilenSeferDetay.sofor_ad_soyad} • {secilenSeferDetay.sofor_telefon}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSecilenSeferDetay(null)}
                    className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Modal Gövde */}
                <div className="p-6 bg-[#fbfbfd] space-y-5 max-h-[75vh] overflow-y-auto">
                  {/* 1. Adım Adım Zaman Çizelgesi */}
                  <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-3">
                    <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Uçtan Uca Zaman Çizelgesi & Süre Analizi
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase block">1. Kiosk Kapı Girişi</span>
                        <span className="font-mono font-semibold text-slate-800 mt-0.5 block">
                          {tarihBicimle(secilenSeferDetay.kiosk_giris_saati)}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase block">2. Tampon Park Süresi</span>
                        <span className="font-mono font-bold text-amber-700 mt-0.5 block">
                          {sureBicimle(secilenSeferDetay.parkSuresiSn)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {tarihBicimle(secilenSeferDetay.park_giris_zamani)}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase block">
                          3. Rampa ({secilenSeferDetay.atanan_rampa_adi || '-'})
                        </span>
                        <span className="font-mono font-bold text-blue-700 mt-0.5 block">
                          {sureBicimle(secilenSeferDetay.rampaSuresiSn)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {tarihBicimle(secilenSeferDetay.rampa_cagri_zamani)}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase block">4. Çıkış / Tamamlanma</span>
                        <span className="font-mono font-semibold text-emerald-700 mt-0.5 block">
                          {tarihBicimle(secilenSeferDetay.islem_bitis_zamani || secilenSeferDetay.cikis_zamani)}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Toplam Saha: {sureBicimle(secilenSeferDetay.toplamSahaSuresiSn)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 2. Resmi Dijital e-İrsaliye ve Sürücü e-İmza Önizleme */}
                  <div className="bg-white rounded-2xl p-4 border border-slate-200/80 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-blue-600" />
                        <span>Resmi Dijital Sevk İrsaliyesi</span>
                      </h4>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        secilenSeferDetay.irsaliye_durumu === 'IMZALANDI'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {secilenSeferDetay.irsaliye_durumu || 'YOK'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 block">İrsaliye No</span>
                        <span className="font-mono font-bold text-slate-900">{secilenSeferDetay.irsaliye_no || '-'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">Yük Cinsi</span>
                        <span className="font-semibold text-slate-800">{secilenSeferDetay.yuk_cinsi || '-'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">Tonaj & Palet</span>
                        <span className="font-semibold text-slate-800">
                          {secilenSeferDetay.tonaj_kg ? `${secilenSeferDetay.tonaj_kg.toLocaleString('tr-TR')} kg` : '-'} / {secilenSeferDetay.palet_sayisi || '-'} Palet
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">Güvenlik Mührü</span>
                        <span className="font-mono font-bold text-slate-800">{secilenSeferDetay.muhur_no || '-'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">QR Kodu</span>
                        <span className="font-mono text-slate-600">{secilenSeferDetay.qr_kod || '-'}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">İrsaliye Tarihi</span>
                        <span className="text-slate-600">{tarihBicimle(secilenSeferDetay.irsaliye_tarihi)}</span>
                      </div>
                    </div>

                    {/* Dijital e-İmza Alanı */}
                    <div className="pt-2 border-t border-slate-100">
                      <span className="text-[11px] font-semibold text-slate-500 block mb-2">
                        Sürücü Dokunmatik e-İmzası:
                      </span>
                      {secilenSeferDetay.sofor_imzasi ? (
                        <div className="p-3 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex items-center justify-center">
                          <img
                            src={secilenSeferDetay.sofor_imzasi}
                            alt="Sürücü e-İmzası"
                            className="max-h-28 object-contain"
                          />
                        </div>
                      ) : (
                        <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-400">
                          Bu sefer için henüz dijital e-imza kaydı bulunmuyor.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Modal Alt Aksiyonlar */}
                <div className="px-6 py-4 border-t border-slate-100 bg-white flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => resmiBelgeYazdir(secilenSeferDetay)}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Resmi Belge Yazdır / PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSecilenSeferDetay(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                  >
                    Kapat
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ================= YENİ TERMİNAL PERSONELİ MODALI ================= */}
      {yeniPersonelModalAcik && (
        <div
          onClick={() => setYeniPersonelModalAcik(false)}
          className="fixed inset-0 z-[1100] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-slate-900" />
                <h3 className="text-sm font-bold text-slate-900">Yeni Terminal Personeli Ekle</h3>
              </div>
              <button
                type="button"
                onClick={() => setYeniPersonelModalAcik(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePersonelEkle} className="p-6 space-y-4 text-xs">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Kullanıcı Adı</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  placeholder="Örn: operator_ist_2 veya kiosk_ank_bati"
                  value={yeniPersonelForm.kullaniciAdi}
                  onChange={(e) => setYeniPersonelForm((f) => ({ ...f, kullaniciAdi: e.target.value.toLowerCase() }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-mono font-semibold text-slate-900 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Görev / Rol</label>
                  <select
                    value={yeniPersonelForm.rol}
                    onChange={(e) => setYeniPersonelForm((f) => ({ ...f, rol: e.target.value as 'OPERATOR' | 'KIOSK' }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-800 outline-none"
                  >
                    <option value="OPERATOR">Rampa Operatörü</option>
                    <option value="KIOSK">Kiosk Kapı Görevlisi</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Terminal Şehri</label>
                  <select
                    value={yeniPersonelForm.sehir}
                    onChange={(e) => setYeniPersonelForm((f) => ({ ...f, sehir: e.target.value as 'ISTANBUL' | 'ANKARA' | 'IZMIR' }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold text-slate-800 outline-none"
                  >
                    <option value="ISTANBUL">İstanbul Terminali</option>
                    <option value="ANKARA">Ankara Terminali</option>
                    <option value="IZMIR">İzmir Terminali</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Giriş Şifresi (En az 6 karakter)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••"
                  value={yeniPersonelForm.sifre}
                  onChange={(e) => setYeniPersonelForm((f) => ({ ...f, sifre: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setYeniPersonelModalAcik(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                >
                  Hesabı Oluştur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= PERSONEL ŞİFRE YENİLEME MODALI ================= */}
      {sifreModalPersonel && (
        <div
          onClick={() => setSifreModalPersonel(null)}
          className="fixed inset-0 z-[1100] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-sm w-full border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-slate-900" />
                <h3 className="text-sm font-bold text-slate-900">Şifre Yenile ({sifreModalPersonel.kullanici_adi})</h3>
              </div>
              <button
                type="button"
                onClick={() => setSifreModalPersonel(null)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePersonelSifreGuncelle} className="p-6 space-y-4 text-xs">
              <p className="text-slate-500">
                <strong>{sifreModalPersonel.sehir}</strong> terminali ({sifreModalPersonel.rol}) hesabı için yeni giriş şifresi belirleyin.
              </p>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Yeni Şifre (En az 6 karakter)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="••••••"
                  value={yeniPersonelSifre}
                  onChange={(e) => setYeniPersonelSifre(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSifreModalPersonel(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={islemYapiliyorId === sifreModalPersonel.id}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  Şifreyi Güncelle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* İTİRAZ İNCELEME & KARAR MODALI */}
      {itirazKararModalIhlal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Sürücü İtiraz İncelemesi</h3>
                <p className="text-[11px] text-slate-500">
                  {itirazKararModalIhlal.plaka} • {itirazKararModalIhlal.ihlal_tipi} (-{itirazKararModalIhlal.ceza_puani} Puan)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setItirazKararModalIhlal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Tutanak Kaydı ({itirazKararModalIhlal.sehir} • {itirazKararModalIhlal.kaynak})
                </span>
                <p className="text-slate-700">{itirazKararModalIhlal.aciklama}</p>
              </div>

              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">
                  Sürücünün İtiraz Gerekçesi
                </span>
                <p className="text-amber-950 font-medium">{itirazKararModalIhlal.itiraz_nedeni}</p>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Yönetici Karar Notu (Sürücüye İletilir)
                </label>
                <textarea
                  rows={3}
                  value={itirazKararNotu}
                  onChange={(e) => setItirazKararNotu(e.target.value)}
                  placeholder="Karar gerekçenizi yazın (boş bırakırsanız standart karar metni kullanılır)..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none focus:border-slate-400 resize-none"
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setItirazKararModalIhlal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                >
                  Kapat
                </button>
                <button
                  type="button"
                  disabled={islemYapiliyorId === itirazKararModalIhlal.id}
                  onClick={() => handleItirazKarar('RED')}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  İtirazı Reddet (Tutanak Geçerli)
                </button>
                <button
                  type="button"
                  disabled={islemYapiliyorId === itirazKararModalIhlal.id}
                  onClick={() => handleItirazKarar('KABUL')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  İtirazı Kabul Et (İptal Et)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* YENİ YÜK EMRİ OLUŞTUR MODALI */}
      {yeniYukModalAcik && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Yeni Yük Emri Oluştur</h3>
              <button type="button" onClick={() => setYeniYukModalAcik(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleYukOlustur} className="p-6 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Müşteri / Firma</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: Arçelik A.Ş."
                    value={yeniYukForm.musteriAdi}
                    onChange={(e) => setYeniYukForm({ ...yeniYukForm, musteriAdi: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Yük Cinsi</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: Paletli Beyaz Eşya"
                    value={yeniYukForm.yukCinsi}
                    onChange={(e) => setYeniYukForm({ ...yeniYukForm, yukCinsi: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kalkış Terminali</label>
                  <select
                    value={yeniYukForm.kalkisSehri}
                    onChange={(e) => setYeniYukForm({ ...yeniYukForm, kalkisSehri: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none"
                  >
                    <option value="ISTANBUL">İstanbul</option>
                    <option value="ANKARA">Ankara</option>
                    <option value="IZMIR">İzmir</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Varış Terminali</label>
                  <select
                    value={yeniYukForm.varisSehri}
                    onChange={(e) => setYeniYukForm({ ...yeniYukForm, varisSehri: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none"
                  >
                    <option value="ANKARA">Ankara</option>
                    <option value="ISTANBUL">İstanbul</option>
                    <option value="IZMIR">İzmir</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tonaj (kg)</label>
                  <input
                    type="number"
                    min={500}
                    required
                    value={yeniYukForm.tonajKg}
                    onChange={(e) => setYeniYukForm({ ...yeniYukForm, tonajKg: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Palet</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={yeniYukForm.paletSayisi}
                    onChange={(e) => setYeniYukForm({ ...yeniYukForm, paletSayisi: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Navlun (₺)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={yeniYukForm.navlunTl}
                    onChange={(e) => setYeniYukForm({ ...yeniYukForm, navlunTl: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Yükleme Başlangıç Tarihi</label>
                  <input
                    type="date"
                    required
                    value={yeniYukForm.baslangicTarihi}
                    onChange={(e) => setYeniYukForm({ ...yeniYukForm, baslangicTarihi: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Son Geçerlilik Tarihi</label>
                  <input
                    type="date"
                    required
                    min={yeniYukForm.baslangicTarihi}
                    value={yeniYukForm.bitisTarihi}
                    onChange={(e) => setYeniYukForm({ ...yeniYukForm, bitisTarihi: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Öncelik</label>
                  <select
                    value={yeniYukForm.oncelik}
                    onChange={(e) => setYeniYukForm({ ...yeniYukForm, oncelik: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none"
                  >
                    <option value="NORMAL">Normal</option>
                    <option value="ACIL">Acil Sevk</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Dağıtım Şekli</label>
                  <select
                    value={yeniYukForm.hedefPlaka}
                    onChange={(e) => setYeniYukForm({ ...yeniYukForm, hedefPlaka: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none"
                  >
                    <option value="">Açık Yük Havuzuna Bırak</option>
                    {musaitSuruculer.map((s) => (
                      <option key={s.id} value={s.plaka} disabled={s.aktif_sefer_var}>
                        Direkt Ata: {s.plaka} {s.aktif_sefer_var ? '(Seferde)' : '(Müsait)'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Operasyon / Teslimat Notu (Opsiyonel)</label>
                <textarea
                  rows={2}
                  placeholder="Örn: Frigorifik dorse (+4°C), teslimatta randevulu boşaltma yapılacaktır..."
                  value={yeniYukForm.notlar}
                  onChange={(e) => setYeniYukForm({ ...yeniYukForm, notlar: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none resize-none"
                />
              </div>

              {yeniYukForm.hedefPlaka && (
                <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-blue-50/70 border border-blue-200">
                  <div>
                    <label className="block font-semibold text-blue-900 mb-1">Kapı Giriş Tarihi</label>
                    <input
                      type="date"
                      value={yeniYukForm.randevuTarihi}
                      onChange={(e) => setYeniYukForm({ ...yeniYukForm, randevuTarihi: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-xl border border-blue-200 bg-white text-slate-900 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-blue-900 mb-1">Kapı Giriş Saati</label>
                    <input
                      type="time"
                      value={yeniYukForm.randevuSaati}
                      onChange={(e) => setYeniYukForm({ ...yeniYukForm, randevuSaati: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-xl border border-blue-200 bg-white text-slate-900 outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setYeniYukModalAcik(false)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold cursor-pointer">
                  Vazgeç
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer">
                  {yeniYukForm.hedefPlaka ? 'Oluştur & TIR’a Ata' : 'Havuza Yayınla'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* HAVUZDAKİ YÜKÜ PLAKAYA ATA MODALI */}
      {yukAtaModalId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Yükü Doğrudan TIR’a Ata</h3>
              <button type="button" onClick={() => setYukAtaModalId(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleYukAta} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Müsait Araç Seçin</label>
                <select
                  required
                  value={yukAtaForm.hedefPlaka}
                  onChange={(e) => setYukAtaForm({ ...yukAtaForm, hedefPlaka: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none"
                >
                  <option value="">Plaka seçiniz...</option>
                  {musaitSuruculer.map((s) => (
                    <option key={s.id} value={s.plaka} disabled={s.aktif_sefer_var}>
                      {s.plaka} ({s.sehir}) {s.aktif_sefer_var ? '— Seferde' : '— Müsait'}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kapı Tarihi</label>
                  <input
                    type="date"
                    required
                    value={yukAtaForm.randevuTarihi}
                    onChange={(e) => setYukAtaForm({ ...yukAtaForm, randevuTarihi: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Kapı Saati</label>
                  <input
                    type="time"
                    required
                    value={yukAtaForm.randevuSaati}
                    onChange={(e) => setYukAtaForm({ ...yukAtaForm, randevuSaati: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 outline-none"
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setYukAtaModalId(null)} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-semibold cursor-pointer">
                  Vazgeç
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer">
                  Ata & QR Oluştur
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
