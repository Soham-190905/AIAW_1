import { getContrastRatio } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';
import { theme } from './theme';

const { background, primary, text } = theme.palette;

describe('theme', () => {
  it.each(['primary', 'success', 'warning', 'error', 'info'] as const)(
    'has readable text in %s, also on its own background and on buttons',
    (name) => {
      const { main, light, contrastText } = theme.palette[name];
      // WCAG 2.2 AA asks for 4.5:1.
      expect(getContrastRatio(main, background.default)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(main, light)).toBeGreaterThanOrEqual(4.5);
      expect(getContrastRatio(contrastText, main)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it('has readable normal and secondary text', () => {
    for (const color of [text.primary, text.secondary, primary.dark]) {
      expect(getContrastRatio(color, background.default)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
