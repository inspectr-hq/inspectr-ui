import React, {
  createContext,
  forwardRef,
  useContext,
  useState,
  useSyncExternalStore
} from 'react';
import { cn } from '../../lib/utils';
import { buildThemeStyle } from '../../utils/themeConfig';

const ThemePortalContext = createContext(null);
const ThemeModeContext = createContext('system');
const ThemeStyleContext = createContext(undefined);

const subscribeColorScheme = (listener) => {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
};
const getColorScheme = () => window.matchMedia('(prefers-color-scheme: dark)').matches;
const getServerColorScheme = () => false;

export function useInspectrColorScheme() {
  const mode = useContext(ThemeModeContext);
  const dark = useSyncExternalStore(subscribeColorScheme, getColorScheme, getServerColorScheme);
  return mode === 'system' ? (dark ? 'dark' : 'light') : mode;
}

// Keep Radix portals inside the same token and font boundary as their trigger.
export const useThemePortalContainer = () => useContext(ThemePortalContext);

// Portals need the owning boundary's overrides, not a possibly different app provider.
export const useInspectrThemeStyle = () => useContext(ThemeStyleContext);

// Keep portalled UI on the owning theme, with provider tokens as the fallback.
export function useInspectrPortalStyle(themeConfig) {
  const ownerStyle = useInspectrThemeStyle();
  return ownerStyle ?? buildFoundationThemeStyle(themeConfig);
}

const tokenAliases = {
  '--inspectr-surface-background': ['background', 'card'],
  '--inspectr-surface-muted': ['muted', 'secondary', 'surface-muted', 'heading-surface', 'popover'],
  '--inspectr-border-subtle': ['border', 'input'],
  '--inspectr-text-primary': ['foreground', 'card-foreground', 'popover-foreground'],
  '--inspectr-text-secondary': ['muted-foreground', 'secondary-foreground'],
  '--inspectr-accent-primary': ['primary', 'primary-emphasis', 'ring'],
  '--inspectr-accent-primary-contrast': ['primary-foreground']
};

export function buildFoundationThemeStyle(themeConfig, style) {
  const tokens = { ...buildThemeStyle(themeConfig), ...style };
  if (!Object.keys(tokens).length) return undefined;
  const aliases = {};
  Object.entries(tokenAliases).forEach(([key, roles]) => {
    if (tokens[key] == null) return;
    roles.forEach((role) => {
      aliases[`--ui-${role}`] = `var(${key})`;
    });
  });
  return { ...aliases, ...tokens };
}

export const InspectrTheme = forwardRef(function InspectrTheme(
  { children, theme = 'system', themeConfig, className, style, ...props },
  ref
) {
  const [portalContainer, setPortalContainer] = useState(null);
  const resolvedStyle = buildFoundationThemeStyle(themeConfig, style);
  const customProperties = Object.fromEntries(
    Object.entries(resolvedStyle || {}).filter(([key]) => key.startsWith('--'))
  );
  return (
    <ThemeModeContext.Provider value={theme}>
      <ThemePortalContext.Provider value={portalContainer}>
        <ThemeStyleContext.Provider value={customProperties}>
          <div
            {...props}
            ref={ref}
            className={cn('inspectr-theme', className)}
            data-theme={theme}
            style={resolvedStyle}
          >
            {children}
            <div ref={setPortalContainer} data-slot="theme-portals" />
          </div>
        </ThemeStyleContext.Provider>
      </ThemePortalContext.Provider>
    </ThemeModeContext.Provider>
  );
});
