import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { windowMetrics, type WindowMetrics } from '../constants/layoutM3';

/** Size class of the window right now (tablet, narrow, short), from its real dimensions. */
export function useResponsive(): WindowMetrics {
  const { width, height } = useWindowDimensions();
  return useMemo(() => windowMetrics(width, height), [width, height]);
}
