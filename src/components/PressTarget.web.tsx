import { Button as AnimateButton } from '@animate-ui/react/primitives/buttons/button';
import React, { forwardRef } from 'react';
import { TouchableOpacity, type TouchableOpacityProps } from 'react-native';

type HostProps = Omit<TouchableOpacityProps, 'style'> & {
  baseStyle: TouchableOpacityProps['style'];
  style?: TouchableOpacityProps['style'];
};

// Animate UI's slot supplies DOM motion styles. Keep the React Native style
// array on a separate prop so the slot can pass its transform through intact.
const WebTouchable = forwardRef<React.ComponentRef<typeof TouchableOpacity>, HostProps>(function WebTouchable({ baseStyle, style, ...props }, ref) {
  return <TouchableOpacity {...props} ref={ref} style={[baseStyle, style]} />;
});

export default function PressTarget({ disabled, style, ...props }: TouchableOpacityProps) {
  return (
    <AnimateButton asChild tapScale={disabled ? 1 : undefined}>
      <WebTouchable {...props} disabled={disabled} baseStyle={style} />
    </AnimateButton>
  );
}
