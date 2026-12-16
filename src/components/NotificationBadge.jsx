import React from 'react';

export default function NotificationBadge({ count, color = 'red', className = '' }) {
  if (!count || count <= 0) return null;

  const colorClass =
    {
      primary: 'bg-primary text-primary-foreground',
      green: 'bg-green-600 text-white',
      orange: 'bg-orange-500 text-white',
      red: 'bg-red-600 text-white'
    }[color] || 'bg-red-600 text-white';

  return (
    <span
      className={`inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none ring-2 ring-background ${colorClass} ${className}`}
    >
      {count}
    </span>
  );
}
