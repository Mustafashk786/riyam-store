# CSS Integration Guide - Theme System

## CSS Variables Setup

Your CSS file should have root variables defined. Here's the structure to ensure compatibility:

### Root Variables (in your main CSS file)

```css
:root {
  /* Theme Colors - Managed by Theme System */
  --primary: #ff2d74;
  --secondary: #ff4757;
  --background: #ffffff;
  --background-alt: #f5f5f5;
  --card-bg: #ffffff;
  --text: #1a1a1a;
  --text-muted: #666666;
  --border: #e0e0e0;
  --pink-pale: #fff5fa;
  --success: #2ed573;
  --warning: #ffa502;
  --error: #ff6348;
  
  /* Legacy Colors (backward compatible) */
  --pink: var(--primary);
  --dark: var(--text);
  --white: var(--background);
  --light-gray: var(--background-alt);
}

/* Dark Mode Overrides */
body.dark {
  --primary: #ff4d8c;
  --secondary: #ff6b9d;
  --background: #121212;
  --background-alt: #1e1e1e;
  --card-bg: #1e1e1e;
  --text: #e0e0e0;
  --text-muted: #999999;
  --border: #333333;
  --pink-pale: #3d1f2a;
}
```

## Component CSS Examples

### Headers & Navigation

**Before (Hardcoded):**
```css
.header {
  background: #ffffff;
  color: #1a1a1a;
  border-bottom: 1px solid #e0e0e0;
}
```

**After (Theme-aware):**
```css
.header {
  background: var(--background);
  color: var(--text);
  border-bottom: 1px solid var(--border);
  transition: background 0.3s ease, color 0.3s ease;
}
```

### Buttons

**Before (Hardcoded):**
```css
.btn-primary {
  background: #ff2d74;
  color: white;
  border: none;
}

.btn-primary:hover {
  background: #e01b62;
}
```

**After (Theme-aware):**
```css
.btn-primary {
  background: var(--primary);
  color: white;
  border: none;
  transition: background 0.2s ease;
}

.btn-primary:hover {
  background: var(--secondary);
}
```

### Cards

**Before (Hardcoded):**
```css
.card {
  background: #ffffff;
  border: 1px solid #e0e0e0;
  color: #1a1a1a;
}
```

**After (Theme-aware):**
```css
.card {
  background: var(--card-bg);
  border: 1px solid var(--border);
  color: var(--text);
  transition: all 0.3s ease;
}
```

### Text & Headings

**Before (Hardcoded):**
```css
h1, h2, h3 {
  color: #1a1a1a;
}

p {
  color: #1a1a1a;
}

.muted {
  color: #666666;
}
```

**After (Theme-aware):**
```css
h1, h2, h3 {
  color: var(--text);
  transition: color 0.3s ease;
}

p {
  color: var(--text);
}

.muted {
  color: var(--text-muted);
}
```

### Backgrounds

**Before (Hardcoded):**
```css
.page-bg {
  background: #ffffff;
}

.section-bg {
  background: #f5f5f5;
}
```

**After (Theme-aware):**
```css
.page-bg {
  background: var(--background);
  transition: background 0.3s ease;
}

.section-bg {
  background: var(--background-alt);
}
```

### Input Fields

**Before (Hardcoded):**
```css
input, textarea {
  background: #ffffff;
  color: #1a1a1a;
  border: 1px solid #e0e0e0;
}

input:focus {
  border-color: #ff2d74;
}
```

**After (Theme-aware):**
```css
input, textarea {
  background: var(--card-bg);
  color: var(--text);
  border: 1px solid var(--border);
  transition: border-color 0.2s ease;
}

input:focus {
  border-color: var(--primary);
}
```

### Status Messages

**Before (Hardcoded):**
```css
.success { color: #2ed573; }
.warning { color: #ffa502; }
.error { color: #ff6348; }
```

**After (Theme-aware):**
```css
.success {
  color: var(--success);
}

.warning {
  color: var(--warning);
}

.error {
  color: var(--error);
}
```

## Smooth Transitions

Add transitions to make theme changes feel natural:

```css
/* Global transition rule */
:root {
  transition: background-color 0.3s ease, color 0.3s ease;
}

/* Component transitions */
.header,
.card,
.btn-primary,
.input-field {
  transition: all 0.3s ease;
}

/* Even smoother: property-specific */
.element {
  background: var(--background);
  color: var(--text);
  transition: 
    background-color 0.3s ease,
    color 0.3s ease,
    border-color 0.2s ease;
}
```

## Gradients with Theme Colors

**Before (Hardcoded):**
```css
.gradient-header {
  background: linear-gradient(135deg, #ff2d74, #ff4757);
}
```

**After (Theme-aware):**
```css
.gradient-header {
  background: linear-gradient(135deg, var(--primary), var(--secondary));
  transition: background 0.3s ease;
}
```

## Overlays & Transparency

**Before (Hardcoded):**
```css
.overlay {
  background: rgba(0, 0, 0, 0.5);
}
```

**After (Theme-aware - adjust based on background):**
```css
.overlay {
  background: rgba(0, 0, 0, 0.5);
}

/* Or use theme colors */
.overlay-themed {
  background: rgba(from var(--background) r g b / 0.3);
}
```

## Box Shadows

**Before (Hardcoded):**
```css
.shadow {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}
```

**After (Theme-aware):**
```css
.shadow {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  /* Shadow doesn't need theming - works cross-theme */
}
```

## Hover States

**Before (Hardcoded):**
```css
.button:hover {
  background: #e01b62;
  color: white;
}
```

**After (Theme-aware):**
```css
.button:hover {
  background: var(--secondary);
  color: white;
  transition: all 0.2s ease;
}
```

## Animation Compatibility

Themes work perfectly with animations:

```css
@keyframes fadeIn {
  from { opacity: 0; background: var(--background); }
  to { opacity: 1; background: var(--card-bg); }
}

.animated-element {
  animation: fadeIn 0.3s ease;
}
```

## Media Query Dark Mode

**Optional: explicit dark mode CSS**

```css
/* Light theme */
:root {
  --background: #ffffff;
  --text: #1a1a1a;
}

/* Dark theme via media query (optional fallback) */
@media (prefers-color-scheme: dark) {
  :root {
    --background: #121212;
    --text: #e0e0e0;
  }
}

/* App-controlled dark mode (takes precedence) */
body.dark {
  --background: #121212;
  --text: #e0e0e0;
}
```

## CSS-in-JS (for React components)

```typescript
import { useTheme } from '../context/ThemeContext';

export const ThemedComponent = () => {
  const { currentTheme } = useTheme();
  
  const styles = {
    container: {
      background: currentTheme.colors.background,
      color: currentTheme.colors.text,
      transition: 'all 0.3s ease'
    },
    button: {
      background: currentTheme.colors.primary,
      borderColor: currentTheme.colors.border,
    }
  };
  
  return <div style={styles.container}>...</div>;
};
```

## Refactoring Checklist

- [ ] Replace `#ffffff` with `var(--background)`
- [ ] Replace `#1a1a1a` with `var(--text)`
- [ ] Replace `#ff2d74` with `var(--primary)`
- [ ] Replace `#e0e0e0` with `var(--border)`
- [ ] Replace `#666666` with `var(--text-muted)`
- [ ] Replace `#f5f5f5` with `var(--background-alt)`
- [ ] Add `transition` properties to interactive elements
- [ ] Test all themes: pink, dark, gold, ocean, emerald
- [ ] Verify dark mode still works
- [ ] Test color contrast (accessibility)

## CSS Variables Compatibility

| Feature | Support |
|---------|---------|
| CSS Variables | IE 11: ❌ | Modern Browsers: ✅ |
| CSS Transitions | IE 9+: ✅ |
| Color inputs | IE: ❌ | Modern Browsers: ✅ |
| :root selector | IE 9+: ✅ |

## Performance Tips

1. **Minimize reflows** - Use CSS variables instead of inline styles
2. **Batch CSS updates** - Apply multiple colors in one operation
3. **Use transitions sparingly** - Not every element needs it
4. **Cache computed colors** - Use CSS custom properties, not JavaScript

## Testing Themes

Manual testing checklist:
- [ ] Load page - correct default theme loads
- [ ] Switch theme - all colors update smoothly
- [ ] Refresh page - theme persists
- [ ] Toggle dark mode - works with current theme
- [ ] Test on mobile - theme switcher accessible
- [ ] Test on different browsers
- [ ] Verify contrast for accessibility

---

**Remember:** Use CSS variables everywhere for consistent theming!
