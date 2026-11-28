import { Navigate, Outlet, useSearchParams } from 'react-router-dom';
import { LoadingScreen } from '@/components/common/LoadingScreen';
import { useAuth } from '@/hooks/useAuth';

export function getSafeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/dashboard';
  }
  return raw;
}

export function GuestRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const [searchParams] = useSearchParams();

  if (isLoading) {
    return <LoadingScreen label="Checking authentication..." />;
  }

  if (isAuthenticated) {
    const target = getSafeRedirectPath(searchParams.get('redirect'));
    return <Navigate to={target} replace />;
  }

  return <Outlet />;
}
