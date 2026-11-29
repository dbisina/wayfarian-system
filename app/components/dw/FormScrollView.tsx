import React, { useEffect, useRef } from 'react';
import { LayoutChangeEvent, Platform, ScrollView, ScrollViewProps, TextInput } from 'react-native';

/** Space left between the focused box and the keyboard. */
const GAP = 24;
/** Longer than KeyboardInset's resize animation. */
const SETTLE_MS = 250;

interface Measurable {
  measureLayout(
    relativeTo: object,
    onSuccess: (x: number, y: number, width: number, height: number) => void,
    onFail: () => void,
  ): void;
}

/**
 * ScrollView for screens with text boxes.
 *
 * On Android the root KeyboardInset shortens the screen when the keyboard opens, but nothing scrolls
 * the focused box back into view, so a box low on the screen stays hidden. When this view gets
 * shorter it scrolls just far enough to show that box. On iOS it is a plain ScrollView.
 */
export default function FormScrollView({ children, onLayout, onScroll, ...rest }: ScrollViewProps) {
  const ref = useRef<ScrollView>(null);
  const offset = useRef(0);
  const height = useRef(0);
  const android = Platform.OS === 'android';

  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (pending.current) clearTimeout(pending.current); }, []);

  const reveal = () => {
    // Both calls exist at runtime (React Native 0.81) but are missing from its TypeScript types.
    const input = TextInput.State.currentlyFocusedInput() as unknown as Measurable | null;
    const content = (ref.current as unknown as { getInnerViewRef?: () => object | null } | null)?.getInnerViewRef?.();
    if (!input || !content) return;
    // Fails harmlessly when the focused box belongs to another screen or a modal.
    input.measureLayout(
      content,
      (_x, y, _w, h) => {
        const target = y + h + GAP - height.current;
        if (target > offset.current) ref.current?.scrollTo({ y: target, animated: true });
      },
      () => {},
    );
  };

  const handleLayout = (e: LayoutChangeEvent) => {
    onLayout?.(e);
    const next = e.nativeEvent.layout.height;
    const shrank = next < height.current;
    height.current = next;
    if (!shrank) return;
    // The keyboard resize is animated, and scrolling before it ends stops short: wait for it.
    if (pending.current) clearTimeout(pending.current);
    pending.current = setTimeout(reveal, SETTLE_MS);
  };

  return (
    <ScrollView
      ref={ref}
      {...rest}
      onLayout={android ? handleLayout : onLayout}
      onScroll={
        android
          ? (e) => {
              offset.current = e.nativeEvent.contentOffset.y;
              onScroll?.(e);
            }
          : onScroll
      }
      scrollEventThrottle={android ? 16 : rest.scrollEventThrottle}
    >
      {children}
    </ScrollView>
  );
}
