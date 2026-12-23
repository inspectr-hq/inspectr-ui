import React, { useId, useRef, useState } from 'react';
import {
  Area,
  AreaChart as RechartsAreaChart,
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  ComposedChart as RechartsComposedChart,
  Dot,
  Line,
  LineChart as RechartsLineChart,
  LabelList,
  XAxis,
  YAxis
} from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartLegend,
  ChartTooltipContent,
  chartColorVariable
} from './chart';
import {
  ChartEmpty,
  ActiveChartData,
  InteractiveChartLegend,
  createChartConfig,
  numberFormatter
} from './chart-adapters';
import { cn } from '../../lib/utils';

// Shared Cartesian composition keeps axes, legends and tooltips consistent.
// Domain screens retain responsibility for metric choice and filter state.
const chartRoots = {
  area: RechartsAreaChart,
  bar: RechartsBarChart,
  combo: RechartsComposedChart,
  line: RechartsLineChart
};
const CartesianChart = React.forwardRef(
  (
    {
      kind,
      data = [],
      categories = [],
      lineCategories = [],
      lineValueFormatter,
      secondaryAxis = false,
      colors,
      index,
      indexFormatter,
      categoryFormatter,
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
      lineStyle = 'linear',
      strokeWidth = 2,
      showPoints = false,
      barOrientation = 'vertical',
      showValues = false,
      onValueChange,
      noDataText = 'No data',
      ...props
    },
    ref
  ) => {
    const config = createChartConfig(categories, colors, categoryFormatter);
    const [legendHeight, setLegendHeight] = useState(60);
    const [selected, setSelected] = useState(null);
    const [activeCategory, setActiveCategory] = useState(null);
    const activeData = useRef();
    const gradientPrefix = useId().replaceAll(':', '');
    const Chart = chartRoots[kind];
    // Combo charts mix marks. Every other kind draws all of its series the same way.
    const isLine = (category) => kind === 'combo' && lineCategories.includes(category);
    const seriesKind = (category) =>
      kind === 'combo' ? (isLine(category) ? 'line' : 'bar') : kind;
    const formatLine = lineValueFormatter || valueFormatter;
    const formatSeries = (value, category) =>
      isLine(category) ? formatLine(value) : valueFormatter(value);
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
      <ChartContainer
        ref={ref}
        className={className}
        config={config}
        {...props}
        onKeyDownCapture={(event) => {
          props.onKeyDownCapture?.(event);
          if (
            event.defaultPrevented ||
            event.target.getAttribute('role') !== 'application' ||
            !onValueChange
          )
            return;
          if (event.key === 'Escape') {
            reset();
            return;
          }
          if (!['Enter', ' '].includes(event.key)) return;
          const row = activeData.current?.[0];
          const position = data.indexOf(row);
          const category = activeCategory || categories.find((key) => row?.[key] != null);
          if (position < 0 || !category) return;
          event.preventDefault();
          selectPoint(
            { payload: row, index: position },
            category,
            seriesKind(category) === 'bar' ? 'bar' : 'dot',
            event
          );
        }}
      >
        <Chart
          data={data}
          layout={kind === 'bar' && barOrientation === 'horizontal' ? 'vertical' : 'horizontal'}
          accessibilityLayer
          aria-label={props['aria-label'] || `${categories.join(', ')} ${kind} chart`}
          margin={{ top: 5 }}
          stackOffset={kind === 'bar' && stack ? 'sign' : undefined}
          onClick={onValueChange ? reset : undefined}
        >
          <ActiveChartData target={activeData} />
          {showGridLines && (
            <CartesianGrid className="stroke-1 stroke-border" horizontal vertical={false} />
          )}
          <XAxis
            padding={showXAxis || showYAxis ? { left: 20, right: 20 } : { left: 0, right: 0 }}
            hide={!showXAxis}
            type={kind === 'bar' && barOrientation === 'horizontal' ? 'number' : 'category'}
            dataKey={kind === 'bar' && barOrientation === 'horizontal' ? undefined : index}
            tickFormatter={
              kind === 'bar' && barOrientation === 'horizontal' ? valueFormatter : indexFormatter
            }
            tick={{ transform: 'translate(0, 6)', fill: 'var(--ui-muted-foreground)' }}
            className="fill-muted-foreground text-xs"
            interval="equidistantPreserveStart"
            tickLine={false}
            axisLine={false}
            minTickGap={5}
          />
          <YAxis
            width={yAxisWidth}
            hide={!showYAxis}
            type={kind === 'bar' && barOrientation === 'horizontal' ? 'category' : 'number'}
            dataKey={kind === 'bar' && barOrientation === 'horizontal' ? index : undefined}
            domain={kind === 'bar' && barOrientation === 'horizontal' ? undefined : [0, 'auto']}
            tick={{ transform: 'translate(-3, 0)', fill: 'var(--ui-muted-foreground)' }}
            className="fill-muted-foreground text-xs"
            tickLine={false}
            axisLine={false}
            tickFormatter={
              kind === 'bar' && barOrientation === 'horizontal' ? indexFormatter : valueFormatter
            }
            allowDecimals
          />
          {kind === 'combo' && secondaryAxis && (
            <YAxis
              yAxisId="secondary"
              orientation="right"
              width={yAxisWidth}
              hide={!showYAxis}
              domain={[0, 'auto']}
              tick={{ transform: 'translate(3, 0)', fill: 'var(--ui-muted-foreground)' }}
              className="fill-muted-foreground text-xs"
              tickLine={false}
              axisLine={false}
              tickFormatter={formatLine}
              allowDecimals
            />
          )}
          <ChartTooltip
            wrapperStyle={{ outline: 'none' }}
            isAnimationActive={false}
            cursor={
              kind === 'bar'
                ? { fill: '#d1d5db', opacity: '0.15' }
                : { stroke: '#d1d5db', strokeWidth: 1 }
            }
            position={{ y: 0 }}
            content={
              showTooltip ? (
                <ChartTooltipContent
                  valueFormatter={formatSeries}
                  labelFormatter={indexFormatter}
                />
              ) : (
                <></>
              )
            }
          />
          {showLegend && (
            <ChartLegend
              itemSorter={null}
              verticalAlign="top"
              height={legendHeight}
              content={
                <InteractiveChartLegend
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
                  style={{ color: `var(${chartColorVariable(category)})` }}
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
            const color = `var(${chartColorVariable(category)})`;
            const mark = seriesKind(category);
            if (mark === 'bar')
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
                >
                  {showValues && (
                    <LabelList
                      dataKey={category}
                      position={barOrientation === 'horizontal' ? 'right' : 'top'}
                      formatter={valueFormatter}
                    />
                  )}
                </Bar>
              );
            const Series = mark === 'area' ? Area : Line;
            const dot = (entry, active = false) => {
              const onlyPoint = data.filter((row) => row[category] != null).length <= 1;
              const isolatedPoint =
                data[entry.index]?.[category] != null &&
                data[entry.index - 1]?.[category] == null &&
                data[entry.index + 1]?.[category] == null;
              const isSelected = selected?.index === entry.index && selected?.category === category;
              if (!showPoints && !active && !onlyPoint && !isolatedPoint && !isSelected)
                return <React.Fragment key={entry.index} />;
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
                yAxisId={isLine(category) && secondaryAxis ? 'secondary' : undefined}
                name={category}
                type={lineStyle}
                dataKey={category}
                stroke={color}
                strokeOpacity={
                  selected || (activeCategory && activeCategory !== category) ? 0.3 : 1
                }
                strokeWidth={strokeWidth}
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
// Draws `categories` as bars and `lineCategories` as lines. Use `secondaryAxis`
// when the lines are measured in a different unit from the bars.
const ComboChart = React.forwardRef(({ categories = [], lineCategories = [], ...props }, ref) => (
  <CartesianChart
    ref={ref}
    kind="combo"
    categories={[...categories, ...lineCategories]}
    lineCategories={lineCategories}
    {...props}
  />
));
ComboChart.displayName = 'ComboChart';
export { AreaChart, BarChart, ComboChart, LineChart };
