import { createContext, useMemo, type ReactNode } from 'react';
import {
  getPermissionsForRole,
  normalizeAppRole,
  type AppRole,
  type PermissionFlags,
} from './permissions';

export interface PermissionContextValue extends PermissionFlags {
  role: AppRole;
  isOwner: boolean;
  isMember: boolean;
  isViewer: boolean;
}

const defaultRole: AppRole = 'VIEWER';

export const PermissionContext = createContext<PermissionContextValue>({
  role: defaultRole,
  isOwner: false,
  isMember: false,
  isViewer: true,
  ...getPermissionsForRole(defaultRole),
});

interface PermissionProviderProps {
  role?: string | null;
  overrides?: Partial<PermissionFlags>;
  children: ReactNode;
}

export function PermissionProvider({
  role,
  overrides,
  children,
}: PermissionProviderProps) {
  const value = useMemo<PermissionContextValue>(() => {
    const normalized = normalizeAppRole(role);
    const base = getPermissionsForRole(normalized);

    return {
      ...base,
      ...overrides,
      role: normalized,
      isOwner: normalized === 'OWNER',
      isMember: normalized === 'MEMBER',
      isViewer: normalized === 'VIEWER',
    };
  }, [role, overrides]);

  return (
    <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>
  );
}

