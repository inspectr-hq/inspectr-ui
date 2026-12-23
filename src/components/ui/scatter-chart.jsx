import React from 'react';
import {
  CartesianGrid,
  Scatter,
  ScatterChart as RechartsScatterChart,
  XAxis,
  YAxis
} from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from './chart';
import { ChartEmpty, createChartConfig, numberFormatter } from './chart-adapters';
import { cn } from '../../lib/utils';

const isNumber = (value) => value != null && value !== '' && Number.isFinite(Number(value));

// Whole decades keep log ticks readable and leave room around the outer points.
export function logTicks(values) {
  const low = Math.floor(Math.log10(Math.min(...values)));
  const high = Math.max(Math.ceil(Math.log10(Math.max(...values))), low + 1);
  return Array.from({ length: high - low + 1 }, (_, index) => Number(`1e${low + index}`));
}

export function scatterPoints(data, x, y, xScale) {
  return data
    .filter((row) => isNumber(row[x]) && isNumber(row[y]))
    .filter((row) => xScale !== 'log' || Number(row[x]) > 0)
    .map((row) => ({ ...row, [x]: Number(row[x]), [y]: Number(row[y]) }));
}

// Compares two measures. Each row is one point, named by its `label` field.
export const ScatterChart = React.forwardRef(
  (
    {
      data = [],
      x,
      y,
      label,
      xScale = 'linear',
      xFormatter = numberFormatter,
      yFormatter = numberFormatter,
      categoryFormatter = (value) => value,
      colors,
      className,
      showGridLines = true,
      showTooltip = true,
      noDataText = 'No data',
      ...props
    },
    ref
  ) => {
    const points = scatterPoints(data, x, y, xScale);
    if (!points.length)
      return (
        <div ref={ref} className={cn('h-80 w-full', className)} {...props}>
          <ChartEmpty>{noDataText}</ChartEmpty>
        </div>
      );
    const ticks = xScale === 'log' ? logTicks(points.map((point) => point[x])) : undefined;
    const axis = {
      type: 'number',
      tickLine: false,
      axisLine: false,
      className: 'fill-muted-foreground text-xs'
    };
    const title = { fill: 'var(--ui-muted-foreground)', style: { textAnchor: 'middle' } };
    const formatters = { [x]: xFormatter, [y]: yFormatter };
    return (
      <ChartContainer
        ref={ref}
        className={className}
        config={createChartConfig([x, y], colors, categoryFormatter)}
        {...props}
      >
        <RechartsScatterChart
          accessibilityLayer
          aria-label={
            props['aria-label'] ||
            `${categoryFormatter(y)} by ${categoryFormatter(x)} scatter chart`
          }
          margin={{ top: 10, right: 16, bottom: 20, left: 8 }}
        >
          {showGridLines && <CartesianGrid className="stroke-1 stroke-border" />}
          <XAxis
            {...axis}
            dataKey={x}
            name={x}
            scale={ticks ? 'log' : 'auto'}
            domain={ticks ? [ticks[0], ticks.at(-1)] : [0, 'auto']}
            ticks={ticks}
            tickFormatter={xFormatter}
            tick={{ fill: 'var(--ui-muted-foreground)' }}
            label={{ ...title, value: categoryFormatter(x), position: 'insideBottom', offset: -12 }}
          />
          <YAxis
            {...axis}
            dataKey={y}
            name={y}
            width={64}
            domain={[0, 'auto']}
            tickFormatter={yFormatter}
            tick={{ fill: 'var(--ui-muted-foreground)' }}
            label={{ ...title, value: categoryFormatter(y), angle: -90, position: 'insideLeft' }}
          />
          {showTooltip && (
            <ChartTooltip
              isAnimationActive={false}
              cursor={{ stroke: 'var(--ui-border)', strokeDasharray: '3 3' }}
              content={
                <ChartTooltipContent
                  hideIndicator
                  labelFormatter={(_, payload) =>
                    String(payload?.[0]?.payload?.[label] ?? 'Uncategorized')
                  }
                  valueFormatter={(value, field) => formatters[field]?.(value) ?? value}
                />
              }
            />
          )}
          <Scatter
            data={points}
            fill={createChartConfig([x], colors)[x].color}
            fillOpacity={0.6}
            isAnimationActive={false}
          />
        </RechartsScatterChart>
      </ChartContainer>
    );
  }
);
ScatterChart.displayName = 'ScatterChart';
