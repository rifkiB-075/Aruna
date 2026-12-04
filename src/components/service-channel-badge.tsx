import type { ServiceChannel } from "@/types";

interface ServiceChannelBadgeProps {
  channel: ServiceChannel | null;
}

/**
 * Badge kanal layanan: sidnok (online), kantor (datang), campuran.
 * ponytail: design system final, icon, warna per kanal.
 */
export function ServiceChannelBadge({ channel }: ServiceChannelBadgeProps) {
  if (!channel) return null;

  const labels: Record<ServiceChannel, string> = {
    sidnok: "Online (Sidnok)",
    kantor: "Datang ke Kantor",
    campuran: "Online & Kantor",
  };

  return (
    <span className="inline-flex items-center rounded-md bg-primary-fixed px-space-sm py-space-xs text-label-md font-medium text-on-primary-fixed-variant ring-1 ring-inset ring-primary/20">
      {labels[channel]}
    </span>
  );
}
