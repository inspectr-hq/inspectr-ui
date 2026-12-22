import React, { useLayoutEffect, useRef } from 'react';
import { badgeTones } from '../../lib/badge-tones';
import { cn } from '../../lib/utils';
import { ChartLegendContent } from './chart';
import { useActiveTooltipDataPoints } from 'recharts';

// Recharts 3's public hook provides the active original rows for keyboard actions.
function ActiveChartData({ target }) {
  const points = useActiveTooltipDataPoints();
  useLayoutEffect(() => {
    target.current = points;
  }, [points, target]);
  return null;
}

const chartColors = [
  'var(--ui-chart-1)',
  'var(--ui-chart-2)',
  'var(--ui-chart-3)',
  'var(--ui-chart-4)',
  'var(--ui-chart-5)',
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

function createChartConfig(categories, colors = chartColors, labelFormatter = (value) => value) {
  return Object.fromEntries(
    categories.map((category, index) => [
      category,
      {
        label: labelFormatter(category),
        color: chartColor(colors[index % colors.length] || 'gray')
      }
    ])
  );
}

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

function InteractiveChartLegend({ onHeightChange, activeCategory, onCategoryChange, ...props }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const measure = () => onHeightChange?.((ref.current?.clientHeight || 20) + 16);
    measure();
    const observer = new ResizeObserver(measure);
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [onHeightChange]);
  return (
    <div ref={ref}>
      <ChartLegendContent
        {...props}
        renderItem={
          onCategoryChange
            ? ({ item, children, className }) => (
                <button
                  type="button"
                  className={cn(
                    className,
                    'min-h-control-sm rounded-sm px-1 outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
                    activeCategory && activeCategory !== item.value && 'opacity-40'
                  )}
                  aria-pressed={activeCategory === item.value}
                  onClick={(event) => {
                    event.stopPropagation();
                    onCategoryChange(item.value);
                  }}
                >
                  {children}
                </button>
              )
            : undefined
        }
      />
    </div>
  );
}

export {
  ActiveChartData,
  ChartEmpty,
  InteractiveChartLegend,
  createChartConfig,
  chartColors,
  chartColor,
  numberFormatter
};
