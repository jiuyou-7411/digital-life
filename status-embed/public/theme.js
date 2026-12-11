const THEMES = new Set(['light', 'dark']);

const ALLOWED_THEME_ORIGINS = new Set([
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:3002',
  'http://127.0.0.1:3002',
  'http://localhost:3010',
  'http://127.0.0.1:3010'
]);

export function resolveTheme({ queryTheme, systemDark }) {
  if (THEMES.has(queryTheme)) {
    return queryTheme;
  }

  return systemDark ? 'dark' : 'light';
}

export function isThemeMessage(value) {
  return Boolean(
    value &&
      typeof value === 'object' &&
      value.type === 'new-api-theme' &&
      THEMES.has(value.theme)
  );
}

export function isAllowedThemeOrigin(origin) {
  if (ALLOWED_THEME_ORIGINS.has(origin)) {
    return true;
  }

  // The embed is normally same-origin in production. Accepting the current
  // document origin keeps theme sync working behind a custom domain while
  // retaining the explicit local development allowlist above.
  return typeof window !== 'undefined' && window.location?.origin === origin;
}

export function applyTheme(theme, root = document.documentElement) {
  if (!THEMES.has(theme)) {
    return false;
  }

  root.dataset.theme = theme;
  return true;
}

export function createThemeController({ queryTheme, mediaQuery, root = document.documentElement }) {
  const hasQueryTheme = THEMES.has(queryTheme);
  let hostTheme = null;
  let userTheme = null;

  const applyResolvedTheme = () => {
    const theme = userTheme || hostTheme || resolveTheme({
      queryTheme: hasQueryTheme ? queryTheme : null,
      systemDark: mediaQuery.matches
    });
    applyTheme(theme, root);
  };

  const handleSystemChange = () => {
    if (!userTheme && !hostTheme && !hasQueryTheme) {
      applyResolvedTheme();
    }
  };

  mediaQuery.addEventListener('change', handleSystemChange);
  applyResolvedTheme();

  return {
    applyHostTheme(theme) {
      if (!THEMES.has(theme)) {
        return false;
      }
      hostTheme = theme;
      applyResolvedTheme();
      return true;
    },
    setUserTheme(theme) {
      if (!THEMES.has(theme)) return false;
      userTheme = theme;
      applyResolvedTheme();
      return true;
    },
    clearUserTheme() {
      userTheme = null;
      applyResolvedTheme();
    },
    dispose() {
      mediaQuery.removeEventListener('change', handleSystemChange);
    }
  };
}
