'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Landmark } from 'lucide-react';
import { serviceNav } from '@/components/features/navigation';
import { id } from '@/lib/i18n';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function LayananMenu() {
  const pathname = usePathname();
  const isActive = serviceNav.some((item) => pathname === item.href);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-current={isActive ? 'page' : undefined}
          className={`inline-flex min-h-touch items-center gap-space-xs whitespace-nowrap rounded-md px-space-xs text-body-md no-underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary ${
            isActive
              ? 'bg-primary-fixed font-semibold text-on-primary-fixed-variant underline decoration-2 underline-offset-4'
              : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
          }`}
        >
          <Landmark className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{id.nav.services}</span>
          <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {serviceNav.map((item) => (
          <DropdownMenuItem key={item.href} asChild>
            <Link
              href={item.href}
              aria-current={pathname === item.href ? 'page' : undefined}
              className={`gap-space-sm ${pathname === item.href ? 'font-semibold underline underline-offset-4' : ''}`}
            >
              <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {item.label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
