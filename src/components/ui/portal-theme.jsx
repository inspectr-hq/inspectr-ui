import React from 'react';
import { useInspectr } from '../../context/InspectrContext.jsx';
import { InspectrTheme, useInspectrColorScheme, useInspectrPortalStyle } from './theme.jsx';

// The boundary lives on the overlay itself. Its portal container keeps child
// overlays inside modal focus/inert boundaries as well as the owning palette.
export const PortalTheme = React.forwardRef(function PortalTheme({ style, ...props }, ref) {
  const { themeConfig } = useInspectr();
  const theme = useInspectrColorScheme();
  const portalStyle = useInspectrPortalStyle(themeConfig);
  return <InspectrTheme ref={ref} theme={theme} {...props} style={{ ...portalStyle, ...style }} />;
});
