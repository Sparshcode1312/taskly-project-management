import { useContext } from 'react';
import {
  PermissionContext,
  type PermissionContextValue,
} from './permission-context';

export function usePermissions(): PermissionContextValue {
  return useContext(PermissionContext);
}

