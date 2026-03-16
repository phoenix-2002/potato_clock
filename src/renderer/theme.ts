// Morandi Color Palette Theme Configuration

export const MorandiTheme = {
  colors: {
    dustyPink: '#D4A5A5',
    sageGreen: '#A8B5A0',
    mutedBlue: '#9EADC8',
    warmBeige: '#C9B8A8',
    softGray: '#B8B8B8',
    background: '#F5F1ED',
    text: '#5A5A5A',
    textLight: '#8A8A8A',
  },
  borderRadius: {
    small: '8px',
    medium: '12px',
    large: '16px',
  },
  transitions: {
    fast: '200ms ease',
    medium: '350ms ease',
    slow: '500ms ease',
  },
  shadows: {
    soft: '0 2px 8px rgba(90, 90, 90, 0.1)',
    medium: '0 4px 12px rgba(90, 90, 90, 0.15)',
  },
};

export type Theme = typeof MorandiTheme;
