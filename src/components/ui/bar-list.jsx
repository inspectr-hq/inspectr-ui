import React from 'react';
import { cn } from '../../lib/utils';
import { numberFormatter } from './chart-adapters';
import { badgeTones } from '../../lib/badge-tones';

const BarList = React.forwardRef(
  (
    {
      data = [],
      valueFormatter = numberFormatter,
      sort = true,
      size = 'sm',
      showValues = true,
      styleVariant = 'inline',
      showTrack = true,
      density = 'comfortable',
      className,
      ...props
    },
    ref
  ) => {
    const ranked = sort ? [...data].sort((a, b) => b.value - a.value) : data;
    const maximum = Math.max(0, ...ranked.map((item) => item.value));
    const compact = size === 'sm';
    const rowHeight = compact ? 'h-6' : 'h-8';
    const labelSize = compact ? 'text-xs' : 'text-sm';
    const rowGap = compact ? 'gap-1' : 'gap-1.5';
    if (styleVariant === 'track') {
      return (
        <div
          ref={ref}
          className={cn(
            'flex flex-col font-normal',
            density === 'compact' ? 'gap-1.5' : 'gap-3',
            className
          )}
          {...props}
        >
          {ranked.map((item, index) => (
            <div key={item.key ?? index} className="flex min-w-0 flex-col gap-1">
              <div className="flex min-w-0 items-baseline justify-between gap-3">
                <span className={cn('min-w-0 truncate text-foreground', labelSize)}>
                  {item.href ? (
                    <a
                      href={item.href}
                      target={item.target ?? '_blank'}
                      rel="noreferrer"
                      className="hover:underline"
                    >
                      {item.name}
                    </a>
                  ) : (
                    item.name
                  )}
                  {item.description != null && (
                    <span className="text-muted-foreground"> ({item.description})</span>
                  )}
                </span>
                {showValues && (
                  <span className={cn('shrink-0 font-medium tabular-nums', labelSize)}>
                    {valueFormatter(item.value)}
                  </span>
                )}
              </div>
              <div
                className={cn('h-2 overflow-hidden rounded-full', showTrack && 'bg-muted')}
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${maximum > 0 && item.value > 0 ? Math.min(100, (item.value / maximum) * 100) : 0}%`,
                    backgroundColor: `rgb(${badgeTones[item.color || 'blue']?.['--badge-rgb'] || '59 130 246'} / 0.9)`
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      );
    }
    return (
      <div ref={ref} className={cn('flex justify-between gap-6 font-normal', className)} {...props}>
        <div className={cn('relative flex w-full flex-col', rowGap)}>
          {ranked.map((item, index) => (
            <div key={item.key ?? index} className="flex w-full items-center rounded-md">
              <div
                data-tone={item.color || undefined}
                className={cn(
                  'ui-ranked-bar flex items-center rounded-sm',
                  rowHeight,
                  item.color && 'ui-ranked-bar-tone'
                )}
                style={{
                  width: `${item.value === 0 ? 0 : Math.max((item.value / maximum) * 100, 2)}%`,
                  '--bar-rgb': badgeTones[item.color]?.['--badge-rgb']
                }}
              >
                <div className="absolute left-2 flex max-w-full pr-4">
                  {item.href ? (
                    <a
                      href={item.href}
                      target={item.target ?? '_blank'}
                      rel="noreferrer"
                      className={cn(
                        'truncate text-secondary-foreground hover:underline',
                        labelSize
                      )}
                    >
                      {item.name}
                      {item.description != null && (
                        <span className="text-secondary-foreground/85"> ({item.description})</span>
                      )}
                    </a>
                  ) : (
                    <p className={cn('truncate text-secondary-foreground', labelSize)}>
                      {item.name}
                      {item.description != null && (
                        <span className="text-secondary-foreground/85"> ({item.description})</span>
                      )}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        {showValues && (
          <div className={cn('flex flex-col', rowGap)}>
            {ranked.map((item, index) => (
              <div
                key={item.key ?? index}
                className={cn('flex items-center justify-end', rowHeight)}
              >
                <p
                  className={cn(
                    'truncate text-right leading-none tabular-nums text-secondary-foreground',
                    labelSize
                  )}
                >
                  {valueFormatter(item.value)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }
);
BarList.displayName = 'BarList';
export { BarList };
