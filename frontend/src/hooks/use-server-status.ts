import { useSyncExternalStore } from 'react';

import {
  getServerStatus,
  subscribeServerStatus,
  type ServerStatus,
} from '@/api/client';

export function useServerStatus(): ServerStatus {
  return useSyncExternalStore(
    subscribeServerStatus,
    getServerStatus,
    () => 'connected'
  );
}
