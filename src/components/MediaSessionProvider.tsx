import { ReactNode } from 'react';
import { useMediaSession } from '@/hooks/useMediaSession';

export function MediaSessionProvider({ children }: { children: ReactNode }) {
  useMediaSession();
  return <>{children}</>;
}
