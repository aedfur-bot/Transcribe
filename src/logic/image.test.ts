import { describe, expect, it } from 'vitest';
import { fitWithin } from './image';

describe('photo downscale sizing', () => {
  it('shrinks the longest edge to the limit and keeps aspect ratio', () => {
    expect(fitWithin(4000, 3000, 1280)).toEqual({ width: 1280, height: 960 });
    expect(fitWithin(3000, 4000, 1280)).toEqual({ width: 960, height: 1280 });
  });
  it('never upscales', () => {
    expect(fitWithin(800, 600, 1280)).toEqual({ width: 800, height: 600 });
  });
});
