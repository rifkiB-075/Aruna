'use client';

import { Shield, AlertCircle, Info } from 'lucide-react';

interface ScopeNoticeProps {
  variant?: 'info' | 'warning' | 'disclaimer';
  title?: string;
  children: React.ReactNode;
  className?: string;
}

const icons = {
  info: Shield,
  warning: AlertCircle,
  disclaimer: Info,
};

const colors = {
  info: 'bg-primary-fixed text-on-primary-fixed border-primary-fixed-dim',
  warning: 'bg-secondary-fixed text-on-secondary-fixed border-secondary-fixed-dim',
  disclaimer: 'bg-tertiary-fixed text-on-tertiary-fixed border-tertiary-fixed-dim',
};

export function ScopeNotice({ variant = 'info', title, children, className = '' }: ScopeNoticeProps) {
  const Icon = icons[variant];

  return (
    <div
      className={`flex gap-space-sm p-space-md rounded-xl border ${colors[variant]} ${className}`}
      role={variant === 'warning' ? 'alert' : 'note'}
    >
      <Icon className="w-5 h-5 shrink-0 mt-0.5 flex-shrink-0" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        {title && <p className="font-label-md text-label-md">{title}</p>}
        <div className="text-body-md text-on-surface-variant mt-1">
          {children}
        </div>
      </div>
    </div>
  );
}
