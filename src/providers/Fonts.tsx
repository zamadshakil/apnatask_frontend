import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

const fonts = {
  'Roboto-Regular': require('../../assets/fonts/Roboto-Regular.ttf'),
  'Roboto-Medium': require('../../assets/fonts/Roboto-Medium.ttf'),
  'Roboto-SemiBold': require('../../assets/fonts/Roboto-SemiBold.ttf'),
  'Roboto-Bold': require('../../assets/fonts/Roboto-Bold.ttf'),
  'Roboto-ExtraBold': require('../../assets/fonts/Roboto-ExtraBold.ttf'),
};

export function Fonts({ children }: React.PropsWithChildren) {
  const [loaded, error] = useFonts(fonts);
  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync().catch(() => undefined);
  }, [loaded, error]);
  return loaded || error ? <>{children}</> : null;
}
