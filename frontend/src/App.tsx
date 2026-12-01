import { useState, useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';
import SurucuPortali from './components/SurucuPortali';
import KioskEkrani from './components/KioskEkrani';
import OperatorPaneli from './components/OperatorPaneli';
import YoneticiPaneli from './components/YoneticiPaneli';
import GirisEkrani from './components/GirisEkrani';
import { Dil, sayfaDiliniUygula } from './utils/ceviri';

export interface KullaniciBilgisi {
  id: string;
  kullaniciAdi: string;
  rol: 'YONETICI' | 'OPERATOR' | 'KIOSK' | 'SURUCU';
  sehir: 'ISTANBUL' | 'ANKARA' | 'IZMIR' | 'YOK';
  plaka?: string | null;
}

export default function App() {
  const [aktifKullanici, setAktifKullanici] = useState<KullaniciBilgisi | null>(() => {
    const kayitli = localStorage.getItem('lojistik_kullanici');
    return kayitli ? JSON.parse(kayitli) : null;
  });

  const [geceModu, setGeceModu] = useState<boolean>(() => {
    return localStorage.getItem('lojistik_gece_modu') === 'true';
  });

  const [dil, setDil] = useState<Dil>(() => {
    return localStorage.getItem('lojistik_dil') === 'EN' ? 'EN' : 'TR';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', geceModu);
    localStorage.setItem('lojistik_gece_modu', String(geceModu));
  }, [geceModu]);

  useEffect(() => {
    localStorage.setItem('lojistik_dil', dil);
    if (!aktifKullanici) return;

    let isApplying = false;
    const uygula = () => {
      if (isApplying) return;
      isApplying = true;
      sayfaDiliniUygula(dil);
      isApplying = false;
    };

    uygula();
    if (dil !== 'EN') return;

    const observer = new MutationObserver(() => {
      uygula();
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [dil, aktifKullanici]);

  const handleCikisYap = () => {
    localStorage.removeItem('lojistik_token');
    localStorage.removeItem('lojistik_kullanici');
    setAktifKullanici(null);
  };

  let icerik = (
    <GirisEkrani
      dil={dil}
      onDilDegistir={setDil}
      onGirisBasarili={(kullanici) => setAktifKullanici(kullanici)}
    />
  );

  if (aktifKullanici) {
    if (aktifKullanici.rol === 'SURUCU') {
      icerik = <SurucuPortali kullanici={aktifKullanici} onCikis={handleCikisYap} />;
    } else if (aktifKullanici.rol === 'KIOSK') {
      icerik = <KioskEkrani kullanici={aktifKullanici} onCikis={handleCikisYap} />;
    } else if (aktifKullanici.rol === 'OPERATOR') {
      icerik = <OperatorPaneli kullanici={aktifKullanici} onCikis={handleCikisYap} />;
    } else if (aktifKullanici.rol === 'YONETICI') {
      icerik = <YoneticiPaneli kullanici={aktifKullanici} onCikis={handleCikisYap} />;
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setGeceModu((v) => !v)}
        title={geceModu ? 'Gündüz Moduna Geç' : 'Gece Moduna Geç'}
        aria-label={geceModu ? 'Gündüz Moduna Geç' : 'Gece Moduna Geç'}
        className="fixed top-3 left-3 z-[60] w-8 h-8 rounded-full flex items-center justify-center border shadow-sm transition-all cursor-pointer bg-white/90 hover:bg-white text-slate-700 border-slate-200 dark:bg-slate-800/95 dark:hover:bg-slate-700 dark:text-amber-300 dark:border-slate-700 backdrop-blur-sm"
      >
        {geceModu ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>
      {aktifKullanici && (
        <button
          type="button"
          data-no-translate="true"
          onClick={() => setDil((d) => (d === 'TR' ? 'EN' : 'TR'))}
          title="Dil Değiştir (TR / EN)"
          className="fixed top-3 left-12 z-[60] h-8 px-2.5 rounded-full flex items-center justify-center border shadow-sm transition-all cursor-pointer text-[11px] font-bold bg-white/90 hover:bg-white text-slate-700 border-slate-200 dark:bg-slate-800/95 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700 backdrop-blur-sm"
        >
          {dil}
        </button>
      )}
      {icerik}
    </>
  );
}
