import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { views } from '../data';
import { viewArt } from './index';

describe('view artwork', () => {
  it('has an artwork component for every view', () => {
    for (const v of views) expect(viewArt[v.id], v.id).toBeTypeOf('function');
  });

  for (const v of views) {
    it(`${v.id} renders without error and stays under 30 KB`, () => {
      const Art = viewArt[v.id];
      const { container } = render(<svg viewBox={v.view_box.join(' ')}><Art /></svg>);
      expect(container.querySelectorAll('svg *').length).toBeGreaterThan(10);
      expect(renderToStaticMarkup(<svg><Art /></svg>).length).toBeLessThan(30 * 1024);
    });
  }
});
