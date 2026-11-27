import React, { useId, useState } from 'react';
import {
  Area,
  AreaChart as RechartsAreaChart,
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Dot,
  Legend,
  Line,
  LineChart as RechartsLineChart,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  ChartContainer,
  ChartEmpty,
  ChartLegendContent,
  ChartTooltipContent,
  createChartConfig,
  numberFormatter
} from './chart';
import { cn } from '../../lib/utils';

// Shared Cartesian composition keeps axes, legends and tooltips consistent.
// Domain screens retain responsibility for metric choice and filter state.
const CartesianChart = React.forwardRef(
  (
    {
      kind,
      data = [],
      categories = [],
      colors,
      index,
      className,
      valueFormatter = numberFormatter,
      showLegend = true,
      showXAxis = true,
      showYAxis = true,
      showGridLines = true,
      showTooltip = true,
      showGradient = true,
      yAxisWidth = 56,
      stack = false,
      onValueChange,
      noDataText = 'No data',
      ...props
    },
    ref
  ) => {
    const config = createChartConfig(categories, colors);
    const [legendHeight, setLegendHeight] = useState(60);
    const [selected, setSelected] = useState(null);
    const [activeCategory, setActiveCategory] = useState(null);
    const gradientPrefix = useId().replaceAll(':', '');
    const Chart =
      kind === 'bar' ? RechartsBarChart : kind === 'line' ? RechartsLineChart : RechartsAreaChart;
    const selectCategory = (category) => {
      const next = activeCategory === category && !selected ? null : category;
      setActiveCategory(next);
      setSelected(null);
      onValueChange?.(next ? { eventType: 'category', categoryClicked: next } : null);
    };
    const selectPoint = (entry, category, eventType, event) => {
      event?.stopPropagation();
      const next =
        selected?.index === entry.index && selected?.category === category
          ? null
          : { index: entry.index, category };
      setSelected(next);
      setActiveCategory(next ? category : null);
      onValueChange?.(next ? { eventType, categoryClicked: category, ...entry.payload } : null);
    };
    const reset = () => {
      if (!activeCategory && !selected) return;
      setSelected(null);
      setActiveCategory(null);
      onValueChange?.(null);
    };
    if (!data?.length)
      return (
        <div ref={ref} className={cn('h-80 w-full', className)} {...props}>
          <ChartEmpty>{noDataText}</ChartEmpty>
        </div>
      );
    return (
      <ChartContainer ref={ref} className={className} config={config} {...props}>
        <Chart
          data={data}
          margin={{ top: 5 }}
          stackOffset={kind === 'bar' && stack ? 'sign' : undefined}
          onClick={onValueChange ? reset : undefined}
        >
          {showGridLines && (
            <CartesianGrid className="stroke-1 stroke-border" horizontal vertical={false} />
          )}
          <XAxis
            padding={showXAxis || showYAxis ? { left: 20, right: 20 } : { left: 0, right: 0 }}
            hide={!showXAxis}
            dataKey={index}
            tick={{ transform: 'translate(0, 6)' }}
            fill=""
            stroke=""
            className="fill-muted-foreground text-xs"
            interval="equidistantPreserveStart"
            tickLine={false}
            axisLine={false}
            minTickGap={5}
          />
          <YAxis
            width={yAxisWidth}
            hide={!showYAxis}
            type="number"
            domain={[0, 'auto']}
            tick={{ transform: 'translate(-3, 0)' }}
            fill=""
            stroke=""
            className="fill-muted-foreground text-xs"
            tickLine={false}
            axisLine={false}
            tickFormatter={valueFormatter}
            allowDecimals
          />
          <Tooltip
            wrapperStyle={{ outline: 'none' }}
            isAnimationActive={false}
            cursor={
              kind === 'bar'
                ? { fill: '#d1d5db', opacity: '0.15' }
                : { stroke: '#d1d5db', strokeWidth: 1 }
            }
            position={{ y: 0 }}
            content={showTooltip ? <ChartTooltipContent valueFormatter={valueFormatter} /> : <></>}
          />
          {showLegend && (
            <Legend
              verticalAlign="top"
              height={legendHeight}
              content={
                <ChartLegendContent
                  onHeightChange={setLegendHeight}
                  activeCategory={activeCategory}
                  onCategoryChange={onValueChange ? selectCategory : undefined}
                />
              }
            />
          )}
          {kind === 'area' &&
            categories.map((category, position) => (
              <defs key={category}>
                <linearGradient
                  id={`${gradientPrefix}-${position}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                  style={{ color: config[category].color }}
                >
                  {showGradient ? (
                    <>
                      <stop
                        offset="5%"
                        stopColor="currentColor"
                        stopOpacity={
                          selected || (activeCategory && activeCategory !== category) ? 0.15 : 0.4
                        }
                      />
                      <stop offset="95%" stopColor="currentColor" stopOpacity={0} />
                    </>
                  ) : (
                    <stop
                      stopColor="currentColor"
                      stopOpacity={
                        selected || (activeCategory && activeCategory !== category) ? 0.1 : 0.3
                      }
                    />
                  )}
                </linearGradient>
              </defs>
            ))}
          {categories.map((category, position) => {
            const color = config[category].color;
            if (kind === 'bar')
              return (
                <Bar
                  key={category}
                  name={category}
                  dataKey={category}
                  type="linear"
                  stackId={stack ? 'a' : undefined}
                  fill={color}
                  isAnimationActive={false}
                  className={onValueChange ? 'cursor-pointer' : undefined}
                  shape={(entry) => {
                    let { x, y, width, height } = entry;
                    if (height < 0) {
                      y += height;
                      height = Math.abs(height);
                    }
                    const muted = selected
                      ? selected.index !== entry.index || selected.category !== category
                      : activeCategory && activeCategory !== category;
                    return (
                      <rect
                        fill={color}
                        x={x}
                        y={y}
                        width={width}
                        height={height}
                        opacity={muted ? 0.3 : entry.fillOpacity}
                      />
                    );
                  }}
                  onClick={
                    onValueChange
                      ? (entry, pointIndex, event) =>
                          selectPoint({ ...entry, index: pointIndex }, category, 'bar', event)
                      : undefined
                  }
                />
              );
            const Series = kind === 'area' ? Area : Line;
            const dot = (entry, active = false) => {
              const onlyPoint = data.filter((row) => Object.hasOwn(row, category)).length <= 1;
              const isSelected = selected?.index === entry.index && selected?.category === category;
              if (!active && !onlyPoint && !isSelected) return <React.Fragment key={entry.index} />;
              return (
                <Dot
                  key={entry.index}
                  cx={entry.cx}
                  cy={entry.cy}
                  r={5}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={cn('stroke-background', onValueChange && 'cursor-pointer')}
                  fill={color}
                  onClick={
                    onValueChange
                      ? (event) => selectPoint(entry, category, 'dot', event)
                      : undefined
                  }
                />
              );
            };
            return (
              <Series
                key={category}
                name={category}
                type="linear"
                dataKey={category}
                stroke={color}
                strokeOpacity={
                  selected || (activeCategory && activeCategory !== category) ? 0.3 : 1
                }
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill={kind === 'area' ? `url(#${gradientPrefix}-${position})` : undefined}
                stackId={kind === 'area' && stack ? 'a' : undefined}
                dot={dot}
                activeDot={(entry) => dot(entry, true)}
                isAnimationActive={false}
              />
            );
          })}
        </Chart>
      </ChartContainer>
    );
  }
);
CartesianChart.displayName = 'CartesianChart';
const AreaChart = React.forwardRef((props, ref) => (
  <CartesianChart ref={ref} kind="area" {...props} />
));
AreaChart.displayName = 'AreaChart';
const BarChart = React.forwardRef((props, ref) => (
  <CartesianChart ref={ref} kind="bar" {...props} />
));
BarChart.displayName = 'BarChart';
const LineChart = React.forwardRef((props, ref) => (
  <CartesianChart ref={ref} kind="line" {...props} />
));
LineChart.displayName = 'LineChart';
export { AreaChart, BarChart, LineChart };
