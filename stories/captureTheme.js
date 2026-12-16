export function resolveCaptureTheme(fallback) {
  if (typeof window === 'undefined') return fallback;
  const theme = new URLSearchParams(window.location.search).get('captureTheme');
  return theme === 'light' || theme === 'dark' ? theme : fallback;
}
