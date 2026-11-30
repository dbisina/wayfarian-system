// app/components/RiderMarker.android.tsx
// Android: the rider on the live-ride map is a single arrowhead pointing the way they face.
// iOS keeps RiderMarker.tsx.

import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Marker } from 'react-native-maps';
import Svg, { Path } from 'react-native-svg';
import { AMBER, INK } from '../constants/design';

interface Props {
  coordinate: { latitude: number; longitude: number };
  /** Degrees clockwise from north. */
  heading: number;
}

export default function RiderMarker({ coordinate, heading }: Props) {
  // A marker is drawn to a bitmap; redraw for a moment so the first draw is complete, then freeze it.
  // Turning is done by the map (the `rotation` prop), which needs no redraw.
  const [frozen, setFrozen] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setFrozen(true), 1500);
    return () => clearTimeout(t);
  }, []);

  return (
    <Marker coordinate={coordinate} flat rotation={heading} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={!frozen} zIndex={5} accessibilityLabel="Your position">
      <View style={{ width: 48, height: 48 }} collapsable={false}>
        <Svg width={48} height={48} viewBox="0 0 48 48">
          <Path d="M24 5 L39 41 L24 32.5 L9 41 Z" fill={AMBER} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        </Svg>
      </View>
    </Marker>
  );
}
