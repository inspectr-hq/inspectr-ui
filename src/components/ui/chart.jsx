import React, { createContext, useContext, useLayoutEffect, useRef } from 'react';
import { ResponsiveContainer } from 'recharts';
import { badgeTones } from '../../lib/badge-tones';
import { cn } from '../../lib/utils';

const ChartContext = createContext(null);
const chartColors = [
  'blue',
  'cyan',
  'sky',
  'indigo',
  'violet',
  'purple',
  'fuchsia',
  'slate',
  'gray',
  'zinc',
  'neutral',
  'stone',
  'red',
  'orange',
  'amber',
  'yellow',
  'lime',
  'green',
  'emerald',
  'teal',
  'pink',
  'rose'
];
const chartColor = (tone = 'blue') =>
  badgeTones[tone] ? `rgb(${badgeTones[tone]['--badge-rgb']})` : tone;
const numberFormatter = (value) => Intl.NumberFormat('us').format(value).toString();

function createChartConfig(categories, colors = chartColors) {
  return Object.fromEntries(
    categories.map((category, index) => [
      category,
      { label: category, color: chartColor(colors[index % colors.length] || 'gray') }
    ])
  );
}

const ChartContainer = React.forwardRef(({ config, className, children, ...props }, ref) => (
  <ChartContext.Provider value={config}>
    <div ref={ref} data-slot="chart" className={cn('h-80 w-full', className)} {...props}>
      <ResponsiveContainer className="h-full w-full">{children}</ResponsiveContainer>
    </div>
  </ChartContext.Provider>
));
ChartContainer.displayName = 'ChartContainer';

function ChartEmpty({ className, children = 'No data' }) {
  return (
    <div
      className={cn(
        'flex h-full w-full items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground',
        className
      )}
    >
      {children}
    </div>
  );
}

function ChartLegendContent({ payload = [], onHeightChange, activeCategory, onCategoryChange }) {
  const config = useContext(ChartContext);
  const ref = useRef(null);
  useLayoutEffect(() => {
    const measure = () =>
      onHeightChange(ref.current?.clientHeight ? ref.current.clientHeight + 20 : 60);
    measure();
    const observer = new ResizeObserver(measure);
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [onHeightChange]);
  return (
    <div ref={ref} className="flex items-center justify-end">
      <ol className="relative flex flex-wrap overflow-hidden">
        {payload
          .filter((item) => item.type !== 'none')
          .map((item) => {
            const label = item.value;
            const Component = onCategoryChange ? 'button' : 'div';
            return (
              <li key={label} className="inline-flex">
                <Component
                  type={onCategoryChange ? 'button' : undefined}
                  aria-pressed={onCategoryChange ? activeCategory === label : undefined}
                  onClick={
                    onCategoryChange
                      ? (event) => {
                          event.stopPropagation();
                          onCategoryChange(label);
                        }
                      : undefined
                  }
                  className={cn(
                    'inline-flex items-center rounded-md px-2 py-0.5 text-sm text-muted-foreground transition-colors',
                    onCategoryChange
                      ? 'cursor-pointer hover:bg-muted hover:text-secondary-foreground'
                      : 'cursor-default',
                    activeCategory && activeCategory !== label && 'opacity-40'
                  )}
                >
                  <svg
                    className="mr-1.5 size-2 shrink-0"
                    style={{ color: config[label]?.color }}
                    fill="currentColor"
                    viewBox="0 0 8 8"
                    aria-hidden="true"
                  >
                    <circle cx="4" cy="4" r="4" />
                  </svg>
                  <p className="truncate whitespace-nowrap">{config[label]?.label ?? label}</p>
                </Component>
              </li>
            );
          })}
      </ol>
    </div>
  );
}

function ChartTooltipContent({
  active,
  payload,
  label,
  valueFormatter = numberFormatter,
  hideLabel = false
}) {
  const config = useContext(ChartContext);
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-background text-sm shadow-inspectr-dropdown">
      {!hideLabel && (
        <div className="border-b border-border px-4 py-2">
          <p className="font-medium text-secondary-foreground">{label}</p>
        </div>
      )}
      <div className="flex flex-col gap-1 px-4 py-2">
        {payload
          .filter((item) => item.type !== 'none')
          .map((item, index) => (
            <div key={`${item.name}-${index}`} className="flex items-center justify-between gap-8">
              <div className="flex items-center gap-2">
                <span
                  className="size-3 shrink-0 rounded-full border-2 border-background shadow-inspectr-card"
                  style={{ backgroundColor: config[item.name]?.color || item.payload?.color }}
                />
                <p className="whitespace-nowrap text-right text-muted-foreground">
                  {config[item.name]?.label ?? item.name}
                </p>
              </div>
              <p className="whitespace-nowrap text-right font-medium tabular-nums text-secondary-foreground">
                {valueFormatter(item.value)}
              </p>
            </div>
          ))}
      </div>
    </div>
  );
}

export {
  ChartContainer,
  ChartEmpty,
  ChartLegendContent,
  ChartTooltipContent,
  createChartConfig,
  chartColors,
  chartColor,
  numberFormatter
};
