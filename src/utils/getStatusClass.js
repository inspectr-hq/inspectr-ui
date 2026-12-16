// src/utils/getStatusClass.js

export const getStatusVariant = (status) => {
  const code = Number(status);
  if (code >= 500 && code < 600) return 'destructive';
  if (code >= 400 && code < 500) return 'warning';
  if (code >= 300 && code < 400) return 'status-redirect';
  if (code >= 200 && code < 300) return 'success';
  if (code >= 100 && code < 200) return 'status-info';
  return 'secondary';
};

const statusClasses = {
  destructive: 'bg-error text-error-foreground',
  warning: 'bg-warning text-warning-foreground',
  'status-redirect': 'bg-status-redirect text-status-redirect-foreground',
  success: 'bg-success text-success-foreground',
  'status-info': 'bg-status-info text-status-info-foreground',
  secondary: 'bg-secondary text-secondary-foreground'
};

export const getStatusClass = (status) => statusClasses[getStatusVariant(status)];

const statusChartColors = {
  success: 'emerald',
  destructive: 'red',
  warning: 'amber',
  'status-info': 'cyan',
  'status-redirect': 'var(--ui-status-redirect-foreground)',
  secondary: 'var(--ui-muted-foreground)'
};

export const getStatusChartColor = (status) => statusChartColors[getStatusVariant(status)];
