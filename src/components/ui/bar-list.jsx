import React from 'react';
import { cn } from '../../lib/utils';
import { numberFormatter } from './chart-adapters';
import { badgeTones } from '../../lib/badge-tones';

const BarList = React.forwardRef(
  ({ data = [], valueFormatter = numberFormatter, sort = true, className, ...props }, ref) => {
    const ranked = sort ? [...data].sort((a, b) => b.value - a.value) : data;
    const maximum = Math.max(0, ...ranked.map((item) => item.value));
    return (
      <div ref={ref} className={cn('flex justify-between gap-6', className)} {...props}>
        <div className="relative flex w-full flex-col gap-1.5">
          {ranked.map((item, index) => (
            <div key={item.key ?? index} className="flex w-full items-center rounded-md">
              <div
                data-tone={item.color || undefined}
                className={cn(
                  'ui-ranked-bar flex h-8 items-center rounded-sm',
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
                      className="truncate whitespace-nowrap text-sm text-secondary-foreground hover:underline"
                    >
                      {item.name}
                    </a>
                  ) : (
                    <p className="truncate whitespace-nowrap text-sm text-secondary-foreground">
                      {item.name}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-1.5">
          {ranked.map((item, index) => (
            <div key={item.key ?? index} className="flex h-8 items-center justify-end">
              <p className="truncate whitespace-nowrap text-sm leading-none text-secondary-foreground">
                {valueFormatter(item.value)}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }
);
BarList.displayName = 'BarList';
export { BarList };
