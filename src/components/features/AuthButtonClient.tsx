'use client';

import Link from 'next/link';
import { useState } from 'react';
import { LogOut, User as UserIcon } from 'lucide-react';
import { visibleAdminNav } from '@/components/features/navigation';
import { id } from '@/lib/i18n';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { AdminRole } from '@/types';

interface AuthButtonClientProps {
  user: { email?: string } | null;
  adminRole?: AdminRole | null;
}

function shortName(email: string): string {
  return email.split('@')[0]?.trim() || id.nav.accountFallback;
}

export function AuthButtonClient({ user, adminRole }: AuthButtonClientProps) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-lg bg-primary px-space-md py-space-sm text-body-md font-semibold text-on-primary no-underline hover:bg-primary-hover focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
      >
        {id.nav.login}
      </Link>
    );
  }

  const adminItems = visibleAdminNav(adminRole);
  const roleLabel = adminRole ? id.roles[adminRole] : null;
  const fullEmail = user.email ?? '';

  async function handleLogout() {
    setIsLoggingOut(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (!res.ok) throw new Error(id.nav.logoutError);
      window.location.href = '/login';
    } catch {
      setError(id.nav.logoutError);
      setIsLoggingOut(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${id.nav.accountMenu} ${shortName(fullEmail)}`}
          className="inline-flex min-h-touch min-w-touch max-w-[min(160px,40vw)] items-center gap-space-sm rounded-lg px-space-sm py-space-xs text-on-surface hover:bg-surface-container focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
        >
          <UserIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="truncate text-body-md">{shortName(fullEmail)}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel className="max-w-[260px]">
          <span className="block truncate text-body-md text-on-surface">{fullEmail}</span>
          {roleLabel && (
            <span className="mt-space-xs block text-label-sm text-on-surface-variant">{roleLabel}</span>
          )}
        </DropdownMenuLabel>

        {adminItems.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-label-sm uppercase tracking-wide text-on-surface-variant">
                {id.nav.adminGroup}
              </DropdownMenuLabel>
              {adminItems.map((item) => (
                <DropdownMenuItem key={item.href} asChild>
                  <Link href={item.href} className="gap-space-sm">
                    <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {item.label}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={isLoggingOut}
          onSelect={(event) => {
            event.preventDefault();
            void handleLogout();
          }}
          className="gap-space-sm"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {isLoggingOut ? id.nav.loggingOut : id.nav.logout}
        </DropdownMenuItem>

        {error && (
          <p role="alert" className="px-space-md py-space-xs text-body-md text-error">
            {error}
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
