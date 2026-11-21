import { AuthButtonClient } from './AuthButtonClient';

interface AuthButtonProps {
  isLoggedIn: boolean;
  email: string | null;
}

/**
 * Tombol masuk/akun. Data sesi diterima dari root layout (server),
 * jadi selalu segar setelah login atau logout.
 */
export function AuthButton({ isLoggedIn, email }: AuthButtonProps) {
  return <AuthButtonClient user={isLoggedIn ? { email: email ?? '' } : null} />;
}