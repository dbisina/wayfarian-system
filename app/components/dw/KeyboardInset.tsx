import React, { useEffect, useState } from 'react';
import { Keyboard, LayoutAnimation, Platform, StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Height of the on-screen keyboard (0 when hidden), on both platforms.
 *
 * Android 15 and Expo SDK 54 draw the app edge to edge, so the old "resize the window" behaviour no
 * longer happens and the keyboard simply covers whatever is at the bottom. Every screen therefore
 * shrinks itself by this height instead.
 */
export function useKeyboardHeight({ androidOnly }: { androidOnly?: boolean } = {}): number {
  const [height, setHeight] = useState(0);
  // Android reports the keyboard without the navigation bar below it, which the app also draws
  // under: leaving it out ends the screen one bar's height behind the keyboard.
  const { bottom } = useSafeAreaInsets();
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    if (androidOnly && ios) return; // no listeners and no animation: the caller changes nothing on iOS
    const glide = (ms?: number) => LayoutAnimation.configureNext(LayoutAnimation.create(ms && ms > 0 ? ms : 180, 'keyboard', 'opacity'));
    const show = Keyboard.addListener(ios ? 'keyboardWillChangeFrame' : 'keyboardDidShow', (e) => {
      glide(e.duration);
      setHeight(Math.max(0, e.endCoordinates.height));
    });
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', (e) => {
      glide(e?.duration);
      setHeight(0);
    });
    return () => { show.remove(); hide.remove(); };
  }, [androidOnly]);
  return Platform.OS === 'android' && height > 0 ? height + bottom : height;
}

/**
 * Wraps screen content so it ends where the keyboard begins. `iosOnly` is for screens shown as a
 * native iOS modal, which sit outside the app's root wrapper; on Android those are ordinary
 * screens that the root wrapper already covers.
 */
export default function KeyboardInset({ androidOnly, ...props }: InsetProps & { androidOnly?: boolean }) {
  // On iOS an Android-only wrapper adds nothing at all: no view and no keyboard listeners.
  if (androidOnly && Platform.OS !== 'android') return <>{props.children}</>;
  return <Inset {...props} />;
}

interface InsetProps { children: React.ReactNode; style?: StyleProp<ViewStyle>; iosOnly?: boolean }

function Inset({ children, style, iosOnly }: InsetProps) {
  const height = useKeyboardHeight();
  const apply = iosOnly ? Platform.OS === 'ios' : true;
  return <View style={[{ flex: 1, paddingBottom: apply ? height : 0 }, style]}>{children}</View>;
}
