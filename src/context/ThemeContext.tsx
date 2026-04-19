import React, { createContext, useContext, useState, useEffect } from 'react';
import { Theme, PRESET_THEMES, applyTheme } from '../services/themeService';

interface ThemeContextType {
  isDark: boolean;
  toggleTheme: () => void;
  currentTheme: Theme;
  setTheme: (themeId: string) => void;
  updateThemeColor: (colorKey: string, colorValue: string) => void;
  saveCustomTheme: (name: string) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const getInitialTheme = (): Theme => {
  const saved = localStorage.getItem('selectedTheme');
  if (saved && PRESET_THEMES[saved]) {
    return PRESET_THEMES[saved];
  }
  return PRESET_THEMES['pink']; // Default theme
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved === 'dark';
  });

  const [currentTheme, setCurrentTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    // Apply theme colors to CSS variables
    applyTheme(currentTheme);
    
    // Apply dark mode class
    if (isDark) {
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
    
    // Save selected theme
    localStorage.setItem('selectedTheme', currentTheme.id);
  }, [isDark, currentTheme]);

  const toggleTheme = () => setIsDark(!isDark);

  const setTheme = (themeId: string) => {
    const theme = PRESET_THEMES[themeId];
    if (theme) {
      setCurrentTheme(theme);
    }
  };

  const updateThemeColor = (colorKey: string, colorValue: string) => {
    // Update current theme colors
    const updatedTheme = {
      ...currentTheme,
      colors: {
        ...currentTheme.colors,
        [colorKey]: colorValue,
      },
    };
    setCurrentTheme(updatedTheme);
  };

  const saveCustomTheme = (name: string) => {
    // Save custom theme to localStorage
    const customThemeId = `custom-${Date.now()}`;
    const customTheme = {
      ...currentTheme,
      id: customThemeId,
      name: name,
      label: name,
    };
    
    const customThemes = JSON.parse(localStorage.getItem('customThemes') || '{}');
    customThemes[customThemeId] = customTheme;
    localStorage.setItem('customThemes', JSON.stringify(customThemes));
    
    setCurrentTheme(customTheme);
  };

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, currentTheme, setTheme, updateThemeColor, saveCustomTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
