'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AdminRole } from '@/types';

interface AdminRouteProps {
  children: React.ReactNode;
  allowedRoles: AdminRole[];
}

/**
 * Client-side role check for admin pages.
 * Server-side enforcement happens in API routes.
 * This provides UX - redirects non-allowed users.
 */
export function AdminRoute({ children, allowedRoles }: AdminRouteProps) {
  const router = useRouter();
  const [role, setRole] = useState<AdminRole | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/role')
      .then(res => {
        if (!res.ok) {
          router.push('/login');
          return null;
        }
        return res.json();
      })
      .then(data => {
        if (data?.role) {
          setRole(data.role);
        } else {
          router.push('/login');
        }
      })
      .catch(() => router.push('/login'))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!role || !allowedRoles.includes(role)) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-space-lg text-center">
        <h1 className="text-headline-lg font-bold text-on-surface mb-space-md">Akses Ditolak</h1>
        <p className="text-body-md text-on-surface-variant">
          Anda tidak memiliki akses ke halaman ini.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}