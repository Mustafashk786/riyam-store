/**
 * Theme System - Centralized theme definitions and management
 */

export interface ThemeColors {
  primary: string;
  secondary?: string;
  background: string;
  'background-alt'?: string;
  'card-bg': string;
  text: string;
  'text-muted'?: string;
  border?: string;
  'pink-pale'?: string;
  success?: string;
  warning?: string;
  error?: string;
}

export interface Theme {
  id: string;
  name: string;
  label: string;
  colors: ThemeColors;
}

export const PRESET_THEMES: Record<string, Theme> = {
  pink: {
    id: 'pink',
    name: 'Pink',
    label: 'Blush',
    colors: {
      primary: '#ff2d74',
      secondary: '#ff4757',
      background: '#ffffff',
      'background-alt': '#f5f5f5',
      'card-bg': '#ffffff',
      text: '#1a1a1a',
      'text-muted': '#666666',
      border: '#e0e0e0',
      'pink-pale': '#fff5fa',
      success: '#2ed573',
      warning: '#ffa502',
      error: '#ff6348',
    },
  },
  dark: {
    id: 'dark',
    name: 'Dark',
    label: 'Midnight',
    colors: {
      primary: '#ff4d8c',
      secondary: '#ff6b9d',
      background: '#121212',
      'background-alt': '#1e1e1e',
      'card-bg': '#1e1e1e',
      text: '#e0e0e0',
      'text-muted': '#999999',
      border: '#333333',
      'pink-pale': '#3d1f2a',
      success: '#2ed573',
      warning: '#ffa502',
      error: '#ff6348',
    },
  },
  gold: {
    id: 'gold',
    name: 'Gold',
    label: 'Luxe',
    colors: {
      primary: '#FFC300',
      secondary: '#FFD700',
      background: '#fff8e1',
      'background-alt': '#fff3cd',
      'card-bg': '#ffffff',
      text: '#1a1a1a',
      'text-muted': '#666666',
      border: '#ffe082',
      'pink-pale': '#fff9e6',
      success: '#2ed573',
      warning: '#ffa502',
      error: '#ff6348',
    },
  },
  ocean: {
    id: 'ocean',
    name: 'Ocean',
    label: 'Marine',
    colors: {
      primary: '#0066cc',
      secondary: '#0099ff',
      background: '#f0f7ff',
      'background-alt': '#e6f2ff',
      'card-bg': '#ffffff',
      text: '#0a1f3f',
      'text-muted': '#556b82',
      border: '#b3d9ff',
      'pink-pale': '#e6f2ff',
      success: '#2ed573',
      warning: '#ffa502',
      error: '#ff6348',
    },
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald',
    label: 'Green',
    colors: {
      primary: '#10b981',
      secondary: '#34d399',
      background: '#ecfdf5',
      'background-alt': '#d1fae5',
      'card-bg': '#ffffff',
      text: '#064e3b',
      'text-muted': '#047857',
      border: '#a7f3d0',
      'pink-pale': '#d1fae5',
      success: '#2ed573',
      warning: '#ffa502',
      error: '#ff6348',
    },
  },
};

/**
 * Apply theme by updating CSS custom properties
 */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  
  Object.entries(theme.colors).forEach(([key, value]) => {
    root.style.setProperty(`--${key}`, value);
  });
}

/**
 * Get CSS variable value
 */
export function getCSSVariableValue(variableName: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${variableName}`).trim();
}

/**
 * Set a single CSS variable
 */
export function setCSSVariable(variableName: string, value: string): void {
  document.documentElement.style.setProperty(`--${variableName}`, value);
}

/**
 * Create a custom theme from current CSS variables
 */
export function createCustomTheme(name: string): Theme {
  const colors: ThemeColors = {
    primary: getCSSVariableValue('--primary'),
    background: getCSSVariableValue('--white'),
    'card-bg': getCSSVariableValue('--white'),
    text: getCSSVariableValue('--dark'),
    'text-muted': getCSSVariableValue('--text-muted'),
    border: getCSSVariableValue('--border'),
    'pink-pale': getCSSVariableValue('--pink-pale'),
  };

  return {
    id: `custom-${Date.now()}`,
    name: name,
    label: name,
    colors,
  };
}

/**
 * Export theme as JSON for storage/sharing
 */
export function exportTheme(theme: Theme): string {
  return JSON.stringify(theme, null, 2);
}

/**
 * Import theme from JSON
 */
export function importTheme(jsonString: string): Theme {
  return JSON.parse(jsonString);
}
