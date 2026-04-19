# Theme System Documentation

## Overview

Your Riyam e-commerce platform now features a fully customizable theme system with:
- ✅ 5 preset themes (Pink, Dark, Gold, Ocean, Emerald)
- ✅ Real-time color customization
- ✅ Dark mode toggle
- ✅ Persistent theme settings (localStorage)
- ✅ Admin panel theme management
- ✅ Clean UI with smooth transitions

## How It Works

### 1. Theme Architecture

**Theme Service** (`src/services/themeService.ts`)
```typescript
interface Theme {
  id: string;
  name: string;
  label: string;
  colors: ThemeColors;
}
```

**Preset Themes:**
- **Pink** (Blush) - Default theme with pink/red primary
- **Dark** (Midnight) - Dark background with bright pink accent
- **Gold** (Luxe) - Premium yellow/gold theme
- **Ocean** (Marine) - Professional blue theme
- **Emerald** (Green) - Fresh green theme

### 2. Theme Colors (CSS Variables)

Each theme defines these color variables:
```css
--primary          /* Main brand color */
--secondary        /* Secondary accent */
--background       /* Page background */
--background-alt   /* Alternative background */
--card-bg          /* Card/container background */
--text             /* Primary text color */
--text-muted       /* Secondary text color */
--border           /* Border color */
--pink-pale        /* Light highlight color */
--success          /* Success state */
--warning          /* Warning state */
--error            /* Error state */
```

### 3. Theme Context API

**Use hooks in any component:**

```typescript
import { useTheme } from '../context/ThemeContext';

export const MyComponent = () => {
  const { 
    isDark, 
    toggleTheme, 
    currentTheme, 
    setTheme, 
    updateThemeColor,
    saveCustomTheme 
  } = useTheme();

  return (
    <div>
      <button onClick={toggleTheme}>
        Switch to {isDark ? 'Light' : 'Dark'} Mode
      </button>
      <button onClick={() => setTheme('gold')}>
        Switch to Gold Theme
      </button>
    </div>
  );
};
```

### 4. UI Components

#### Theme Switcher Component
Located: `src/components/ThemeSwitcher.tsx`

Features:
- Dropdown menu with all preset themes
- Shows current theme with checkmark
- Color preview circle for each theme
- Located in navbar header

```typescript
import { ThemeSwitcher } from '../components/ThemeSwitcher';

export const Navbar = () => {
  return (
    <header>
      <ThemeSwitcher /> {/* Automatically themed */}
    </header>
  );
};
```

### 5. Admin Panel Theme Control

**Location:** Admin Panel → Theme Tab

**Features:**
1. **Preset Themes** - Quick switch to predefined themes
2. **Custom Color Picker**
   - Primary Color (brand/accent)
   - Background Color
   - Text Color
3. **Live Preview** - Preview changes in real-time
4. **Color Input** - Both visual color picker and hex input

**How to Customize:**
1. Go to Admin Panel → Click "Theme" tab
2. Choose a preset theme OR customize colors
3. Colors apply instantly across the site
4. Theme persists in localStorage on page refresh

### 6. How Themes Work (Technical Flow)

**1. Theme Selection:**
```
User selects theme → setTheme() → ThemeContext updates → applyTheme() called
```

**2. CSS Variable Application:**
```typescript
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  Object.entries(theme.colors).forEach(([key, value]) => {
    root.style.setProperty(`--${key}`, value);
  });
}
```

**3. Color Update:**
```
updateThemeColor('primary', '#ff0000')
  → Current theme colors update
  → CSS variable updates
  → UI re-renders with new color
```

**4. Persistence:**
- Theme ID saved to `localStorage.selectedTheme`
- Loaded on app start via `getInitialTheme()`
- Dark/Light mode saved to `localStorage.theme`

### 7. Adding a Custom Theme

**Option 1: Programmatically**

```typescript
import { applyTheme } from '../services/themeService';

const myCustomTheme: Theme = {
  id: 'custom-rose',
  name: 'Rose',
  label: 'Rose Garden',
  colors: {
    primary: '#e11d48',
    secondary: '#f40c7d',
    background: '#faf5ff',
    'background-alt': '#f5edfa',
    'card-bg': '#ffffff',
    text: '#1a1a1a',
    'text-muted': '#666666',
    border: '#ede9fe',
    'pink-pale': '#fce7f3',
    success: '#2ed573',
    warning: '#ffa502',
    error: '#ff6348',
  },
};

applyTheme(myCustomTheme);
```

**Option 2: In Admin Panel**
1. Select a preset theme
2. Customize colors using color pickers
3. Colors auto-save to current theme

### 8. CSS Variable Usage in Styles

**All components automatically use theme colors:**

```css
.button {
  background: var(--primary);
  color: var(--white);
  border: 1px solid var(--border);
}

.header {
  background: var(--background);
  color: var(--text);
}

.card {
  background: var(--card-bg);
  border-radius: 8px;
}
```

### 9. Extending Color Variables

**Add new color to all themes:**

1. Update `ThemeColors` interface:
```typescript
interface ThemeColors {
  // ... existing colors
  'custom-color': string;
}
```

2. Add to all preset themes:
```typescript
export const PRESET_THEMES = {
  pink: {
    // ... existing colors
    'custom-color': '#ff0099',
  },
  dark: {
    // ... existing colors
    'custom-color': '#ff4477',
  },
  // ... etc
};
```

3. Use in CSS:
```css
.element {
  color: var(--custom-color);
}
```

### 10. Dark Mode + Theme System

**Dark mode works with themes:**

- Each theme has dark-optimized colors
- Dark class applied to `<body>` when `isDark = true`
- CSS can target both:
  ```css
  .element {
    background: var(--background);
    color: var(--text);
  }
  
  body.dark .element {
    /* Optional dark-specific overrides */
  }
  ```

### 11. Local Storage Keys

- `selectedTheme` - Current theme ID (e.g., "pink", "dark", "gold")
- `theme` - Dark/Light mode ("light" or "dark")
- `customThemes` - User-created custom themes (JSON)

### 12. Performance Considerations

- Theme colors applied via `setProperty()`
- No page reload required
- Changes instant across entire app
- CSS variables cached by browser

### 13. Browser Compatibility

Works in all modern browsers that support:
- CSS Custom Properties (Variables): ✅ IE 11 not supported
- localStorage: ✅ All browsers
- Color picker input: ✅ All modern browsers

**For IE11 support:** Use CSS-in-JS fallback

### 14. Styling Tips

**Good practice:**
```css
/* Use variables for all colors */
.card {
  background: var(--card-bg);        /* ✅ Good */
  border: 1px solid var(--border);   /* ✅ Good */
  color: var(--text);                /* ✅ Good */
}

/* ❌ Avoid hardcoding colors */
.card {
  background: #ffffff;               /* ❌ Won't theme */
  color: #1a1a1a;                    /* ❌ Won't theme */
}
```

### 15. Migration from Old System

The new theme system is **fully backward compatible**. All existing CSS classes and styles continue to work:

- Old color approach: `class="pink-bg"` - Still works
- New approach: `style={{ background: 'var(--primary)' }}` - Recommended for new code

## Summary

The theme system provides:
1. ✅ Easy theme switching from navbar
2. ✅ Advanced customization from admin panel
3. ✅ Real-time color updates
4. ✅ Persistent across sessions
5. ✅ Works with dark mode
6. ✅ No breaking changes
7. ✅ Extensible for custom themes

Start using themes immediately - select from the palette icon in the navbar!
