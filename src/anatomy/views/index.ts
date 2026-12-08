import type { ComponentType } from 'react';
import DriverSideCombination from './DriverSideCombination';

/** Artwork component for each view id in src/data/views.json. */
export const viewArt: Record<string, ComponentType> = {
  'combo-driver-side': DriverSideCombination,
};
