import { TopScopeNotice } from '@/components/features/TopScopeNotice';
import { BentoPromptCard } from '@/components/features/BentoPromptCard';
import { ChatDock } from '@/components/features/ChatDock';
import {
  ShieldCheck,
  Shield,
  ShieldAlert,
  CheckCircle2,
  Headset,
  MapPin,
} from 'lucide-react';

export default function HomePage() {
  return (
    <>
      <TopScopeNotice />
      <div className="w-full max-w-5xl mx-auto px-space-md lg:px-space-xl pt-space-lg pb-space-xl flex flex-col items-center">
        <div className="w-full text-center max-w-3xl mb-space-xl flex flex-col items-center">
          <div className="mb-space-md inline-flex items-center gap-space-xs rounded-full bg-primary-fixed px-space-md py-1 text-label-md text-on-primary-fixed-variant shadow-sm">
            <ShieldCheck className="w-[18px] h-[18px]" />
            <span>Asisten Literasi Kependudukan Kota Semarang</span>
          </div>
          <h1 className="mb-space-xs text-headline-display-mobile font-bold tracking-tight text-on-surface md:text-headline-display">
            Mau tanya apa tentang layanan kependudukan?
          </h1>
          <p className="text-h3 text-primary mb-space-sm font-semibold">
            Tanya dulu, datang dengan berkas lengkap.
          </p>
          <p className="text-body-md text-neutral-secondary max-w-2xl">
            Ketik pertanyaan Anda di bawah, atau pilih topik yang paling sering dibutuhkan warga berikut untuk panduan instan:
          </p>
        </div>

        <div className="grid w-full grid-cols-1 gap-space-md sm:grid-cols-2 lg:grid-cols-12">
          <BentoPromptCard
            size="large"
            title="Syarat KTP-el kalau hilang atau rusak"
            description="Surat kehilangan polsek, KK ber-barcode, dan tanpa perlu pengantar RT/RW. Cek alur pencetakan cepat tanpa perantara."
            iconName="CreditCard"
            prompt="Apa saja syarat KTP-el yang hilang di Semarang?"
            badge={{ label: 'Paling Sering Ditanya', iconName: 'Flame' }}
          />
          <BentoPromptCard
            size="medium"
            title="Cara aktivasi IKD digital"
            description="Syarat aktivasi aplikasi IKD di HP dan verifikasi wajah cepat di TPDK terdekat."
            iconName="Smartphone"
            prompt="Bagaimana cara dan syarat aktivasi Identitas Kependudukan Digital (IKD)?"
            ctaLabel="Pelajari berkas"
          />
          <BentoPromptCard
            size="medium"
            title="Pindah antarkota: berkas apa saja?"
            description="Penerbitan SKPWNI tanpa surat RT/RW sesuai Perpres 96/2018 secara daring."
            iconName="ArrowRightLeft"
            prompt="Apa berkas dan tata cara pindah domisili antarkota keluar Semarang?"
            ctaLabel="Konsultasikan alur"
          />
          <BentoPromptCard
            size="medium"
            title="Beda KK baru & perubahan KK"
            description="Pecah KK menikah baru vs penambahan kelahiran anak atau pembaruan status biodata."
            iconName="UserPlus"
            prompt="Apa perbedaan syarat membuat Kartu Keluarga baru dan perubahan KK?"
            ctaLabel="Lihat panduan KK"
          />
          <BentoPromptCard
            size="medium"
            title="Simulasi Cek Kebutuhanku"
            description="Wizard langkah demi langkah mencari tahu berkas akurat sesuai kondisi spesifik Anda."
            iconName="ClipboardCheck"
            prompt=""
            variant="link"
            href="/cek-kebutuhan"
            ctaLabel="Mulai Kuesioner Mandiri"
            badge={{ label: 'Fitur Cerdas' }}
          />
          <a
            href="/cek-hoaks"
            className="lg:col-span-6 bg-surface rounded-xl p-space-lg text-left shadow-sm hover:shadow-md hover:bg-surface-container-low transition-all duration-200 flex flex-col justify-between group focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 min-h-[150px] no-underline"
          >
            <div>
              <div className="flex items-center gap-space-sm mb-space-xs">
                <div className="w-9 h-9 rounded-lg bg-surface-container-high text-primary flex items-center justify-center">
                  <Shield className="w-[22px] h-[22px]" />
                </div>
                <span className="text-label-md font-semibold uppercase tracking-wide text-secondary">
                  Klarifikasi Berita
                </span>
              </div>
              <h2 className="text-h3 text-on-surface mb-space-xs group-hover:text-primary transition-colors">
                Cek Fakta & Hoaks Layanan
              </h2>
              <p className="text-body-md text-neutral-secondary">
                Daftar hoaks seputar pungutan biaya, isu blangko KTP kosong, hingga syarat berbelit yang sudah tidak berlaku.
              </p>
            </div>
            <div className="mt-space-md flex items-center gap-1 text-label-md text-primary">
              <span>Klarifikasi Isu Beredar</span>
              <ShieldCheck className="w-[18px] h-[18px]" />
            </div>
          </a>
          <div className="lg:col-span-6 bg-surface-container-high rounded-xl p-space-lg flex flex-col justify-between shadow-sm">
            <div>
              <div className="flex items-center gap-space-sm text-secondary mb-space-xs">
                <ShieldAlert className="w-[22px] h-[22px]" />
                <span className="text-label-md uppercase tracking-wider font-semibold">Komitmen Bebas Pungli</span>
              </div>
              <h2 className="text-h3 text-on-surface mb-space-xs font-semibold">
                Semua Layanan Gratis: Rp 0,-
              </h2>
              <p className="text-body-md text-on-surface-variant">
                Seluruh penerbitan dokumen resmi di Kota Semarang tidak dipungut biaya sepeser pun. Jangan berikan uang atau mandat digital kepada oknum/calo mana pun.
              </p>
            </div>
            <div className="mt-space-md flex items-center gap-space-sm text-label-md text-on-surface-variant">
              <CheckCircle2 className="h-[18px] w-[18px] text-success" />
              <span>Laporkan pungli via Kanal Saber Pungli Kota Semarang</span>
            </div>
          </div>
        </div>
        <div id="lokasi-tpdk" className="mt-space-lg flex w-full flex-col items-center justify-between gap-space-md rounded-xl bg-surface p-space-md shadow-sm md:flex-row">
          <div className="flex items-center gap-space-md">
            <div className="w-12 h-12 rounded-xl bg-surface-container-low flex items-center justify-center text-primary flex-shrink-0">
              <Headset className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-h3 text-on-surface">Butuh bantuan petugas langsung?</h3>
              <p className="text-body-md text-neutral-secondary">
                Jika memiliki kendala NIK ganda atau sengketa data kependudukan, konsultasikan di loket pelayanan tatap muka.
              </p>
            </div>
          </div>
          <a
            href="#lokasi-tpdk"
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-space-xs rounded-xl bg-surface-container px-space-md py-space-xs text-label-md text-primary no-underline transition-colors hover:bg-surface-container-high focus:outline-none focus:ring-2 focus:ring-primary sm:w-auto"
          >
            <MapPin className="w-5 h-5" />
            <span>Daftar Lokasi TPDK</span>
          </a>
        </div>
      </div>
      <ChatDock />
    </>
  );
}
