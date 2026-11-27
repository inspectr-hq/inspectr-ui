import React, { createContext, useContext, useState } from 'react';
import { cn } from '../../lib/utils';
import { buildThemeStyle } from '../../utils/themeConfig';

const ThemePortalContext = createContext(null);

// Keep Radix portals inside the same token and font boundary as their trigger.
export const useThemePortalContainer = () => useContext(ThemePortalContext);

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

export function InspectrTheme({
  children,
  theme = 'system',
  themeConfig,
  className,
  style,
  ...props
}) {
  const [portalContainer, setPortalContainer] = useState(null);
  return (
    <ThemePortalContext.Provider value={portalContainer}>
      <div
        {...props}
        className={cn('inspectr-theme', className)}
        data-theme={theme}
        style={buildFoundationThemeStyle(themeConfig, style)}
      >
        {children}
        <div ref={setPortalContainer} data-slot="theme-portals" />
      </div>
    </ThemePortalContext.Provider>
  );
}
