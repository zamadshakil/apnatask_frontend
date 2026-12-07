import React, { createContext, forwardRef, useContext } from 'react';
import { StyleSheet, Text as NativeText, TextInput as NativeTextInput, type TextInputProps, type TextProps, type TextStyle } from 'react-native';
import { roboto } from '../styles/roboto';

const InheritedWeight = createContext<TextStyle['fontWeight']>(undefined);

export const Text = forwardRef<React.ComponentRef<typeof NativeText>, TextProps>(function Text({ style, children, ...props }, ref) {
  const parent = useContext(InheritedWeight);
  const weight = StyleSheet.flatten(style)?.fontWeight ?? parent;
  return (
    <InheritedWeight.Provider value={weight}>
      <NativeText {...props} ref={ref} style={[style, roboto(weight)]}>{children}</NativeText>
    </InheritedWeight.Provider>
  );
});

export const TextInput = forwardRef<NativeTextInput, TextInputProps>(function TextInput({ style, ...props }, ref) {
  const weight = StyleSheet.flatten(style)?.fontWeight;
  return <NativeTextInput {...props} ref={ref} style={[style, roboto(weight)]} />;
});
