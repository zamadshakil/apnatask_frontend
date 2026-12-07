import { AnimateUIProvider } from '@animate-ui/react/provider';
import { useShouldReduceMotion } from '@animate-ui/react/utils/motion';
import React from 'react';

export function MotionSettings({ children }: React.PropsWithChildren) {
  return <AnimateUIProvider reducedMotion="user">{children}</AnimateUIProvider>;
}

export const useAppReducedMotion = useShouldReduceMotion;
