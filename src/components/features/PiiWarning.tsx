'use client';

import { AlertTriangle } from 'lucide-react';

interface PiiWarningProps {
  message?: string;
  className?: string;
}

export function PiiWarning({ message, className = '' }: PiiWarningProps) {
  const defaultMessage = 'Jangan bagikan NIK, KK, No. Akta, atau OTP ke siapapun termasuk kami. Staf Disdukcapil tidak pernah minta data sensitif lewat chat.';

  return (
    <div
      className={`flex gap-space-sm p-space-md rounded-xl bg-warning/10 border border-warning/30 text-warning text-body-md ${className}`}
      role="alert"
    >
      <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 flex-shrink-0" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="font-label-md text-label-md">Peringatan Keamanan</p>
        <p className="mt-1">{message || defaultMessage}</p>
      </div>
    </div>
  );
}
