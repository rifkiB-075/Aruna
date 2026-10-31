'use client';

import { useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import { AuthButtonClient } from './AuthButtonClient';

/**
 * Fetch user client-side untuk dipakai di client components
 */
export function AuthButton() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        setUser(data.user);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Show login button immediately, update when loaded
  return <AuthButtonClient user={user} />;
}
