import { AuthButtonClient } from './AuthButtonClient';
import type { AdminRole } from '@/types';

interface AuthButtonProps {
  isLoggedIn: boolean;
  email: string | null;
  adminRole?: AdminRole | null;
}

/**
 * Tombol masuk/akun. Data sesi dan peran diterima dari root layout (server),
 * jadi selalu segar setelah login atau logout dan tidak dipercaya dari klien.
 */
export function AuthButton({ isLoggedIn, email, adminRole }: AuthButtonProps) {
  return <AuthButtonClient user={isLoggedIn ? { email: email ?? '' } : null} adminRole={adminRole} />;
}
