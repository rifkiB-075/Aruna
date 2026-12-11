import { permanentRedirect } from "next/navigation";

/**
 * Wizard legacy /kebutuhanku digantikan /cek-kebutuhan. Jangan pertahankan
 * dua daftar syarat yang berbeda.
 */
export default function KebutuhankuPage() {
  permanentRedirect("/cek-kebutuhan");
}
