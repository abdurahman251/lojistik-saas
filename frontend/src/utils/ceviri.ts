export type Dil = 'TR' | 'EN';

// En uzun ifadeden kısa ifadeye doğru sıralı kapsamlı TR -> EN Lojistik Sözlüğü
const SOZLUK: Array<[string, string]> = [
  // Navigasyon & Başlıklar
  ['Kontrol Kulesi & Harita', 'Control Tower & Map'],
  ['Yük Havuzu & Sefer Dağıtım Masası', 'Load Pool & Dispatch Desk'],
  ['Yük Havuzu & Sefer Seçimi', 'Load Pool & Trip Selection'],
  ['Açık Yük Havuzu & Sefer Seçimi', 'Open Load Pool & Trip Selection'],
  ['Yük Havuzu', 'Load Pool'],
  ['Seferler & e-İrsaliye', 'Trips & e-Waybill'],
  ['İhlal & Duyuru', 'Violations & Alerts'],
  ['Filo & Personel', 'Fleet & Staff'],
  ['Yönetici Kontrol Kulesi', 'Admin Control Tower'],
  ['Sürücü Operasyon Portalı', 'Driver Operations Portal'],
  ['Saha & Rampa Operasyon Merkezi', 'Yard & Dock Operations Center'],
  ['İnsansız Kapı & Kiosk Terminali', 'Unmanned Gate & Kiosk Terminal'],
  ['Çıkış Yap', 'Sign Out'],
  ['Tüm Verileri Yenile', 'Refresh All Data'],

  // Kontrol Kulesi & Harita
  ['Canlı Türkiye GPS & Otoyol Telemetri Haritası', 'Live Turkey GPS & Highway Telemetry Map'],
  ['Yeşil: Canlı GPS Sinyali • Mavi: Otoyol Takibi • Kırmızı: Gecikmeli Araç', 'Green: Live GPS • Blue: Highway Tracking • Red: Delayed Vehicle'],
  ['GPS Simülasyonu Başlat', 'Start GPS Simulation'],
  ['GPS Simülasyonu Aktif', 'GPS Simulation Active'],
  ['Sıfırla', 'Reset'],
  ['Tüm Türkiye', 'All Turkey'],
  ['Yoldaki & Sahadaki Tırlar', 'Trucks En Route & On-Site'],
  ['Haritada görmek için araca tıklayın', 'Click a vehicle to locate on map'],
  ['Haritada odaklanmak için tıkla', 'Click to focus on map'],
  ['Darboğaz & İstisna Radarı', 'Bottleneck & Exception Radar'],
  ['Tüm terminaller ve güzergahlar optimal akışta; kritik darboğaz veya SLA aşımı tespit edilmedi.', 'All terminals and corridors are flowing optimally; no critical bottleneck or SLA breach detected.'],
  ['Yoldaki Aktif Tır', 'Active En Route'],
  ['Tampon Parkta', 'In Buffer Yard'],
  ['Rampada İşlemde', 'At Dock'],
  ['Onay Bekleyen Tır', 'Pending Approval'],
  ['Bekleyen başvuru yok', 'No pending applications'],
  ['İncelemek için tıklayın', 'Click to review'],
  ['Tampon Park', 'Buffer Yard'],
  ['Yoldan Gelen', 'Inbound'],
  ['Canlı Cihaz GPS', 'Live Device GPS'],
  ['Otoyol Rota Hesabı', 'Highway Route Est.'],

  // Yük Havuzu
  ['Havuzda Bekleyen', 'Waiting in Pool'],
  ['Sürücü seçimine açık yükler', 'Loads open for driver selection'],
  ['Atandı / Yolda', 'Assigned / En Route'],
  ['Teslim Edilen', 'Delivered'],
  ['Tamamlanan iş emirleri', 'Completed work orders'],
  ['Toplam Navlun', 'Total Freight'],
  ['Aktif & tamamlanan iş hacmi', 'Active & completed volume'],
  ['Yeni Yük Emri Oluştur', 'Create New Load Order'],
  ['Müşteri & Öncelik', 'Customer & Priority'],
  ['Müşteri / Firma', 'Customer / Company'],
  ['Güzergah', 'Route'],
  ['Yük & Tonaj', 'Cargo & Weight'],
  ['Yük Cinsi', 'Cargo Type'],
  ['Tonaj (kg)', 'Weight (kg)'],
  ['Navlun', 'Freight'],
  ['Atanan Plaka / QR', 'Assigned Plate / QR'],
  ['Havuzda serbest', 'Open in pool'],
  ['Plakaya Ata', 'Assign to Plate'],
  ['Yükü Doğrudan TIR’a Ata', 'Assign Load Directly to Truck'],
  ['Yükleme Başlangıç Tarihi', 'Loading Start Date'],
  ['Son Geçerlilik Tarihi', 'Valid Until Date'],
  ['Dağıtım Şekli', 'Dispatch Mode'],
  ['Açık Yük Havuzuna Bırak', 'Publish to Open Load Pool'],
  ['Havuza Yayınla', 'Publish to Pool'],
  ['Oluştur & TIR’a Ata', 'Create & Assign'],
  ['Ata & QR Oluştur', 'Assign & Generate QR'],
  ['Öncelik', 'Priority'],
  ['Acil Sevk', 'Urgent Dispatch'],
  ['ACİL SEVK', 'URGENT'],
  ['Tüm Terminaller', 'All Terminals'],
  ['Sadece Acil', 'Urgent Only'],
  ['Yük Havuzundan İş Emri Seçin', 'Select Work Order from Pool'],
  ['Seçili Sefer & Kapı Planı', 'Selected Trip & Gate Plan'],
  ['Geçerli Tarih Aralığı:', 'Valid Date Range:'],
  ['Kapı Giriş Tarihi', 'Gate Entry Date'],
  ['Kapı Giriş Saati', 'Gate Entry Time'],
  ['Şoför Adı Soyadı', 'Driver Full Name'],
  ['İletişim Tel', 'Contact Phone'],
  ['Yükü Üstlen & Kapı QR Kodu Oluştur', 'Claim Load & Generate Gate QR'],
  ['✓ Seçili İş Emri', '✓ Selected Order'],
  ['Şu Anda Açık Yük Bulunmuyor', 'No Open Loads Available'],
  ['Filtreye Uygun Yük Bulunamadı', 'No Loads Match Filter'],

  // Seferler & e-İrsaliye
  ['Sefer & İrsaliye Arşivi', 'Trip & Waybill Archive'],
  ['CSV İndir', 'Export CSV'],
  ['Yazdır / PDF', 'Print / PDF'],
  ['İncele', 'Inspect'],
  ['İmzalı e-İrsaliye', 'Signed e-Waybill'],
  ['İrsaliye yok', 'No waybill'],
  ['Randevu Bekliyor', 'Awaiting Gate'],
  ['Tamamlandı', 'Completed'],
  ['Yolda (Sevk)', 'En Route'],
  ['İptal', 'Cancelled'],

  // İhlal, İtiraz & Duyuru
  ['Açık İhlal Tutanakları', 'Open Violation Tickets'],
  ['Kritik Seviye İhlal', 'Critical Violations'],
  ['Riskli Araç / Plaka', 'High-Risk Vehicles'],
  ['Çözümlenen Kayıt', 'Resolved Tickets'],
  ['İtirazları Filtrele', 'Filter Appeals'],
  ['İtirazı İncele', 'Review Appeal'],
  ['Sürücü İtiraz İncelemesi', 'Driver Appeal Review'],
  ['Sürücünün İtiraz Gerekçesi', 'Driver Appeal Reason'],
  ['Yönetici Karar Notu (Sürücüye İletilir)', 'Manager Decision Note (Sent to Driver)'],
  ['İtirazı Kabul Et (İptal Et)', 'Accept Appeal (Cancel Ticket)'],
  ['İtirazı Reddet (Tutanak Geçerli)', 'Reject Appeal (Keep Active)'],
  ['İtiraz İnceleniyor', 'Appeal Under Review'],
  ['Tutanağa İtiraz Et', 'Appeal Ticket'],
  ['İtirazı Gönder', 'Submit Appeal'],
  ['Yeni İhlal Tutanağı Kes', 'Issue Violation Ticket'],
  ['Filoya Toplu Duyuru Gönder', 'Broadcast Fleet Announcement'],
  ['Duyuruyu Yayınla', 'Publish Announcement'],
  ['Çözüldü', 'Resolved'],
  ['İptal Et', 'Cancel'],
  ['Yeniden Aç', 'Reopen'],

  // Filo & Terminal Personel Yönetimi
  ['Bekleyen Onaylar', 'Pending Approvals'],
  ['Aktif Filo', 'Active Fleet'],
  ['Reddedilenler', 'Rejected'],
  ['Terminal Personeli', 'Terminal Staff'],
  ['Yeni Terminal Personeli Ekle', 'Add Terminal Staff'],
  ['Yeni Personel Hesabı', 'New Staff Account'],
  ['Şifre Yenileme', 'Reset Password'],
  ['Şifreyi Güncelle', 'Update Password'],
  ['Onayla', 'Approve'],
  ['Reddet', 'Reject'],
  ['Aktif Et', 'Activate'],
  ['Pasife Al', 'Suspend'],

  // Operatör & Kiosk & Sürücü Ortak
  ['Saha Park Alanı', 'Buffer Yard Slots'],
  ['Rampa İşlemi Başlat', 'Start Dock Operation'],
  ['Rampaya Ata', 'Assign to Dock'],
  ['Yüklemeyi Tamamla & İrsaliye Oluştur', 'Complete Loading & Issue Waybill'],
  ['Boşaltmayı Tamamla', 'Complete Unloading'],
  ['QR Kod Okut', 'Scan QR Code'],
  ['Sorgula ve Girişi Onayla', 'Verify & Approve Entry'],
  ['İrsaliyeyi İmzala & Yola Çık', 'Sign Waybill & Depart'],
  ['Yönetici Duyuruları & Tutanaklar', 'Manager Alerts & Tickets'],
  ['Operasyon Bildirimleri', 'Operation Notifications'],
  ['İhlal Tutanaklarım', 'My Violation Tickets'],
  ['Aktif Ceza Puanım', 'Active Penalty Points'],
  ['Seferi İptal Et', 'Cancel Trip'],
  ['Vazgeç', 'Cancel'],
  ['Kapat', 'Close'],
  ['Kaydet', 'Save'],
  ['Sil', 'Delete'],
  ['Durum', 'Status'],
  ['Aksiyon', 'Action'],
  ['Plaka', 'Plate'],
  ['Müşteri', 'Customer'],
  ['Terminal', 'Terminal'],
  ['Tarih', 'Date'],
  ['Saat', 'Time'],
  ['Palet', 'Pallet'],
  ['Havuzda', 'In Pool'],
  ['Atandı', 'Assigned'],
  ['Yolda', 'En Route'],
  ['Teslim Edildi', 'Delivered'],
  ['Açık', 'Open'],
  ['KALKIŞ', 'ORIGIN'],
  ['VARIŞ', 'DEST'],
  ['Seç', 'Select'],
];

const orijinalMetinler = new WeakMap<Text, string>();
const orijinalAttrlar = new WeakMap<Element, Record<string, string>>();

function metniCevir(trMetin: string): string {
  if (!trMetin || !trMetin.trim()) return trMetin;
  let sonuc = trMetin;

  // Tam eşleşme hızlı yolu
  for (const [tr, en] of SOZLUK) {
    if (sonuc.trim() === tr) {
      return sonuc.replace(tr, en);
    }
  }

  // Kısmi ifade eşleşmeleri
  for (const [tr, en] of SOZLUK) {
    if (sonuc.includes(tr)) {
      sonuc = sonuc.split(tr).join(en);
    }
  }
  return sonuc;
}

function dugumuGuncelle(node: Node, dil: Dil) {
  if (node.nodeType === Node.TEXT_NODE) {
    const textNode = node as Text;
    const parent = textNode.parentElement;
    if (!parent) return;
    if (parent.closest('[data-no-translate="true"]') || parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE') {
      return;
    }

    if (dil === 'EN') {
      if (!orijinalMetinler.has(textNode)) {
        orijinalMetinler.set(textNode, textNode.nodeValue || '');
      }
      const kaynak = orijinalMetinler.get(textNode) || '';
      const cevrilmis = metniCevir(kaynak);
      if (cevrilmis !== textNode.nodeValue) {
        textNode.nodeValue = cevrilmis;
      }
    } else {
      const orijinal = orijinalMetinler.get(textNode);
      if (orijinal !== undefined && textNode.nodeValue !== orijinal) {
        textNode.nodeValue = orijinal;
      }
    }
    return;
  }

  if (node.nodeType === Node.ELEMENT_NODE) {
    const el = node as Element;
    if (el.getAttribute('data-no-translate') === 'true') return;

    const izlenenAttr = ['placeholder', 'title'];
    if (dil === 'EN') {
      let kayit = orijinalAttrlar.get(el);
      if (!kayit) {
        kayit = {};
        for (const attr of izlenenAttr) {
          const val = el.getAttribute(attr);
          if (val) kayit[attr] = val;
        }
        orijinalAttrlar.set(el, kayit);
      }
      for (const attr of izlenenAttr) {
        const kaynak = kayit[attr];
        if (kaynak) {
          const cevrilmis = metniCevir(kaynak);
          if (el.getAttribute(attr) !== cevrilmis) {
            el.setAttribute(attr, cevrilmis);
          }
        }
      }
    } else {
      const kayit = orijinalAttrlar.get(el);
      if (kayit) {
        for (const attr of izlenenAttr) {
          if (kayit[attr] && el.getAttribute(attr) !== kayit[attr]) {
            el.setAttribute(attr, kayit[attr]);
          }
        }
      }
    }

    node.childNodes.forEach((child) => dugumuGuncelle(child, dil));
  }
}

export function sayfaDiliniUygula(dil: Dil) {
  dugumuGuncelle(document.body, dil);
}

