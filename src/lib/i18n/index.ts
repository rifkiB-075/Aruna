/**
 * String antarmuka Bahasa Indonesia. Komponen tidak menulis teks UI secara
 * langsung agar varian bahasa lain dapat ditambahkan tanpa menyentuh markup.
 */
export const id = {
  nav: {
    services: 'Layanan',
    login: 'Masuk',
    accountMenu: 'Menu akun',
    accountFallback: 'Akun',
    adminGroup: 'Halaman admin',
    logout: 'Keluar',
    loggingOut: 'Keluar...',
    logoutError: 'Terjadi kesalahan saat keluar',
    openNavigation: 'Buka menu navigasi',
    closeNavigation: 'Tutup menu',
    mainNavigation: 'Navigasi utama',
    quickNavigation: 'Navigasi cepat',
    navigationMenu: 'Menu navigasi',
    newChat: 'Obrolan baru',
    privacy: 'Privasi',
    skipToContent: 'Lewati ke konten utama',
    brandSubtitle: 'Portal Edukasi Disdukcapil',
  },
  language: {
    label: 'Bahasa tampilan',
    javaneseSoon: 'Bahasa Jawa akan segera tersedia',
  },
  theme: {
    enableDark: 'Aktifkan mode gelap',
    enableLight: 'Aktifkan mode terang',
    darkActive: 'Mode gelap aktif',
    lightActive: 'Mode terang aktif',
  },
  roles: {
    editor: 'Editor',
    reviewer: 'Penyetuju',
    super_admin: 'Admin sistem',
  },
} as const;
