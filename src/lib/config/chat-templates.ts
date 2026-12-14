/**
 * Teks balasan non-LLM chatbot (sapaan, di luar cakupan, klarifikasi, fallback).
 * Kanal resmi selalu dari konfigurasi (OFFICIAL_CHANNEL_TEXT) dan disisipkan
 * lewat placeholder {kanal_resmi}; jangan diisi dari pengetahuan model.
 */

export const FALLBACK_OPENINGS: readonly string[] = [
  "Informasi belum tersedia di sumber resmi yang kami miliki, jadi saya tidak ingin menebak.",
  "Informasi belum tersedia untuk pertanyaan ini di sumber resmi yang kami miliki.",
  "Informasi belum tersedia di sumber resmi yang kami miliki saat ini.",
];

export const FALLBACK_CLOSING = "Silakan hubungi Disdukcapil Kota Semarang melalui kanal resmi: {kanal_resmi}.";

export const GREETING_REPLIES: readonly string[] = [
  "Halo, ada yang bisa saya bantu tentang layanan administrasi kependudukan?",
  "Halo, silakan tanya syarat atau alur layanan kependudukan yang ingin Anda ketahui.",
  "Terima kasih sudah menghubungi Aruna. Ada layanan kependudukan yang ingin ditanyakan?",
];

export const OUT_OF_SCOPE_REPLY =
  "Maaf, pertanyaan itu di luar cakupan portal ini. Portal ini hanya membantu informasi layanan administrasi kependudukan (syarat, alur, biaya, dan waktu layanan). Untuk hal lain, silakan hubungi kanal resmi: {kanal_resmi}.";

export const DOCUMENT_REQUEST_OPENING =
  "Maaf, saya tidak bisa membuatkan, mengajukan, atau memperpanjang dokumen. Aruna hanya memberi informasi. Untuk mengurusnya, gunakan kanal resmi: {kanal_resmi}. Jangan bagikan kata sandi, OTP, atau PIN kepada siapa pun, termasuk kepada saya.";

export const CLARIFY_TEMPLATE =
  "Supaya saya bisa membantu dengan tepat, maksud Anda yang mana? Silakan pilih atau jelaskan lebih rinci:\n{opsi}";

export function withOfficialChannel(template: string, officialChannel: string): string {
  return template.replaceAll("{kanal_resmi}", officialChannel);
}

export function pickVariant<T>(variants: readonly T[], random: () => number = Math.random): T {
  const index = Math.min(variants.length - 1, Math.max(0, Math.floor(random() * variants.length)));
  return variants[index]!;
}
