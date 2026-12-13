export const NO_CONTEXT_MARKER = "[[TIDAK_CUKUP]]";

/** Netralkan pembatas di dalam isi agar data tidak bisa menutup blok lebih awal. */
function neutralizeDelimiters(body: string): string {
  return body.replaceAll("<<<", "‹‹‹").replaceAll(">>>", "›››");
}

/** Pembatas data agar konteks/pertanyaan tidak tercampur dengan instruksi. */
export function wrapAsData(
  label: "KONTEKS_SUMBER" | "PERTANYAAN_WARGA",
  body: string,
): string {
  return `<<<${label}\n${neutralizeDelimiters(body)}\n${label}>>>`;
}
