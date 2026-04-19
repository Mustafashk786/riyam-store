import React, { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { PRESET_THEMES } from '../services/themeService';

export const ThemeSwitcher: React.FC = () => {
  const { currentTheme, setTheme } = useTheme();
  const [showDropdown, setShowDropdown] = useState(false);

  const themes = Object.values(PRESET_THEMES);

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: '0 8px',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          fontSize: '14px',
          color: 'var(--text)',
          transition: 'opacity 0.2s',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.7')}
        onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
        title="Change theme"
      >
        <i className="fas fa-palette"></i>
        <span style={{ fontSize: '12px', opacity: 0.7 }}>{currentTheme.label}</span>
      </button>

      {showDropdown && (
        <div
          style={{
            position: 'absolute',
            top: '100%',
            right: 0,
            background: 'var(--card-bg)',
            border: '1px solid var(--border)',
            borderRadius: '8px',
            padding: '8px',
            minWidth: '150px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            zIndex: 1000,
            marginTop: '8px',
          }}
        >
          {themes.map((theme) => (
            <button
              key={theme.id}
              onClick={() => {
                setTheme(theme.id);
                setShowDropdown(false);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                width: '100%',
                padding: '10px 12px',
                background: currentTheme.id === theme.id ? 'var(--pink-pale)' : 'transparent',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '13px',
                color: 'var(--text)',
                transition: 'background 0.2s',
              }}
              onMouseEnter={(e) => {
                if (currentTheme.id !== theme.id) {
                  e.currentTarget.style.background = 'var(--background-alt)';
                }
              }}
              onMouseLeave={(e) => {
                if (currentTheme.id !== theme.id) {
                  e.currentTarget.style.background = 'transparent';
                }
              }}
            >
              <div
                style={{
                  width: '16px',
                  height: '16px',
                  background: theme.colors.primary,
                  borderRadius: '50%',
                  border: '2px solid var(--border)',
                }}
              />
              <span>{theme.name}</span>
              {currentTheme.id === theme.id && <i className="fas fa-check" style={{ marginLeft: 'auto', fontSize: '12px' }} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
