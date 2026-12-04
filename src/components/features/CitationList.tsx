export interface Citation {
  title: string;
  section?: string;
  effectiveDate: string;
  url?: string;
}

interface CitationListProps {
  citations?: Citation[];
  markers?: string[];
}

/**
 * Daftar sitasi jawaban AI. Penanda [n] dapat diklik menuju butir sumber
 * yang sesuai, sehingga klaim "berdasarkan sumber resmi" bisa diperiksa.
 */
export function CitationList({ citations = [], markers = [] }: CitationListProps) {
  const uniqueMarkers = markers.filter((marker, index) => markers.indexOf(marker) === index);
  const markerNumbers = [
    ...new Set(
      uniqueMarkers.flatMap((marker) => marker.match(/\d+/g) ?? [])
    ),
  ].filter((number) => Number(number) >= 1 && Number(number) <= citations.length);

  if (citations.length === 0 && uniqueMarkers.length === 0) return null;

  return (
    <section
      id="daftar-sumber"
      aria-label="Sumber resmi"
      className="mt-space-md rounded-lg border border-outline-variant bg-surface p-space-md"
    >
      <h3 className="text-label-md font-semibold text-on-surface">Sumber resmi</h3>
      {citations.length > 0 ? (
        <ul className="mt-space-xs list-disc space-y-space-xs pl-space-lg text-body-md text-on-surface-variant [&>li]:break-words">
          {citations.map((citation, index) => (
            <li
              key={`${citation.title}-${citation.section ?? ''}-${index}`}
              id={`sumber-${index + 1}`}
              className="scroll-mt-24"
            >
              {citation.url ? (
                <a
                  href={citation.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-primary underline underline-offset-2 hover:text-primary-hover focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {citation.title}
                </a>
              ) : (
                <span className="font-semibold text-on-surface">{citation.title}</span>
              )}
              {citation.section ? `, ${citation.section}` : ''} (berlaku {citation.effectiveDate})
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-space-xs break-words text-body-md text-on-surface-variant">
          Penanda sumber pada jawaban: {uniqueMarkers.join(' ')}
        </p>
      )}
      {citations.length > 0 && markerNumbers.length > 0 && (
        <p className="mt-space-sm text-body-md text-on-surface-variant">
          Lihat sumber:{' '}
          {markerNumbers.map((number, index) => (
            <span key={number}>
              {index > 0 ? ' ' : ''}
              <a
                href={`#sumber-${number}`}
                className="rounded font-semibold text-primary underline underline-offset-2 hover:text-primary-hover focus:outline-none focus:ring-2 focus:ring-primary"
                aria-label={`Lihat sumber nomor ${number}`}
              >
                [{number}]
              </a>
            </span>
          ))}
        </p>
      )}
    </section>
  );
}
