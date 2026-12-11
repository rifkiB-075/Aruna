import Link from 'next/link';
import {
  ArrowRight,
  MessageSquare,
  CreditCard,
  Smartphone,
  ArrowRightLeft,
  UserPlus,
  ClipboardCheck,
  Flame,
} from 'lucide-react';
import { buildChatPromptHref } from './prompt-link';

const iconMap = {
  CreditCard,
  Smartphone,
  ArrowRightLeft,
  UserPlus,
  ClipboardCheck,
  Flame,
};

interface BentoPromptCardProps {
  title: string;
  description: string;
  iconName: keyof typeof iconMap;
  prompt: string;
  badge?: { label: string; iconName?: keyof typeof iconMap };
  ctaLabel?: string;
  size?: 'large' | 'medium' | 'small';
  variant?: 'button' | 'link';
  href?: string;
}

/**
 * BentoPromptCard: kartu bento grid untuk prompt/fitur shortcuts.
 * Sesuai Stitch beranda_aruna_chat_first_empty_state bento tiles.
 */
export function BentoPromptCard({
  title,
  description,
  iconName,
  prompt,
  badge,
  ctaLabel = 'Klik untuk tanya topik ini',
  size = 'medium',
  variant = 'button',
  href,
}: BentoPromptCardProps) {
  const sizeClasses = {
    large: 'lg:col-span-8',
    medium: 'lg:col-span-4',
    small: 'lg:col-span-3',
  };

  const targetHref = variant === 'link' && href ? href : buildChatPromptHref(prompt);

  const Icon = iconMap[iconName];
  const BadgeIcon = badge?.iconName ? iconMap[badge.iconName] : undefined;

  return (
    <Link
      href={targetHref}
      className={`
        ${sizeClasses[size]}
        bg-surface rounded-xl p-space-lg text-left shadow-sm
        hover:shadow-md hover:bg-surface-container-low transition-all duration-200
        flex flex-col justify-between group
        focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2
        min-h-[160px]
      `}
    >
      <div>
        {/* Header with badge & arrow */}
        <div className="flex items-center justify-between gap-space-sm mb-space-sm">
          {badge && (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-secondary-fixed px-space-sm py-1 text-label-md font-semibold text-on-secondary-fixed">
              {BadgeIcon && <BadgeIcon className="w-4 h-4" />}
              {badge.label}
            </span>
          )}
          {!badge && (
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary">
              <Icon className="w-6 h-6" />
            </div>
          )}
          <ArrowRight
            className="w-[22px] h-[22px] text-outline group-hover:text-primary group-hover:translate-x-1 transition-all"
            aria-hidden="true"
          />
        </div>

        {/* Title */}
        <h2
          className={`
            ${size === 'large' ? 'text-h2' : 'text-h3'}
            text-on-surface mb-space-xs group-hover:text-primary transition-colors
          `}
        >
          {title}
        </h2>

        {/* Description */}
        <p className="text-body-md text-neutral-secondary">{description}</p>
      </div>

      {/* CTA footer */}
      <div className="mt-space-md flex items-center gap-space-xs pt-space-xs text-label-md text-primary">
        <span>{ctaLabel}</span>
        {variant === 'link' ? <ArrowRight className="w-4 h-4" aria-hidden="true" /> : <MessageSquare className="w-4 h-4" aria-hidden="true" />}
      </div>
    </Link>
  );
}
