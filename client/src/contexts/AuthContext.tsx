import { createContext, useEffect, useMemo, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { setUnauthorizedHandler } from '@/services/api';
import { authService } from '@/services/auth.service';
import type { LoginPayload, RegisterPayload, User } from '@/types/auth.types';

export const AUTH_QUERY_KEY = ['auth', 'me'] as const;

export interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  isLoggingIn: boolean;
  isRegistering: boolean;
  isLoggingOut: boolean;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const { data: user = null, isLoading } = useQuery<User | null>({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      try {
        return await authService.getCurrentUser();
      } catch {
        return null;
      }
    },
    retry: false,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    setUnauthorizedHandler(() => {
      const currentUser = queryClient.getQueryData<User | null>(AUTH_QUERY_KEY);
      if (currentUser) {
        queryClient.setQueryData(AUTH_QUERY_KEY, null);
        queryClient.removeQueries({
          predicate: (query) => query.queryKey[0] !== 'auth',
        });
        toast.error('Your session has expired. Please sign in again.');
      }
    });

    return () => setUnauthorizedHandler(null);
  }, [queryClient]);

  const loginMutation = useMutation({
    mutationFn: authService.login,
    onSuccess: (authenticatedUser) => {
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== 'auth',
      });
      queryClient.setQueryData(AUTH_QUERY_KEY, authenticatedUser);
    },
  });

  const registerMutation = useMutation({
    mutationFn: authService.register,
    onSuccess: (authenticatedUser) => {
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== 'auth',
      });
      queryClient.setQueryData(AUTH_QUERY_KEY, authenticatedUser);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      queryClient.setQueryData(AUTH_QUERY_KEY, null);
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== 'auth',
      });
    },
  });

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login: loginMutation.mutateAsync,
      register: registerMutation.mutateAsync,
      logout: logoutMutation.mutateAsync,
      isLoggingIn: loginMutation.isPending,
      isRegistering: registerMutation.isPending,
      isLoggingOut: logoutMutation.isPending,
    }),
    [
      user,
      isLoading,
      loginMutation.mutateAsync,
      loginMutation.isPending,
      registerMutation.mutateAsync,
      registerMutation.isPending,
      logoutMutation.mutateAsync,
      logoutMutation.isPending,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

