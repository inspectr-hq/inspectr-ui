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
