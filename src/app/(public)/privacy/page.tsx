import { permanentRedirect } from "next/navigation";

/**
 * /privacy adalah duplikat lama dari /privasi yang memuat catatan internal
 * dan nomor kontak kedaluwarsa. Satu-satunya kebijakan privasi yang berlaku
 * adalah /privasi.
 */
export default function PrivacyPage() {
  permanentRedirect("/privasi");
}
