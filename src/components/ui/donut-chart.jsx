import React, { useId, useState } from 'react';
import { Pie, PieChart, Sector } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, chartColorVariable } from './chart';
import { ChartEmpty, chartColors, createChartConfig, numberFormatter } from './chart-adapters';
import { cn } from '../../lib/utils';

const DonutChart = React.forwardRef(
  (
    {
      data = [],
      category = 'value',
      index = 'name',
      colors = chartColors,
      className,
      valueFormatter = numberFormatter,
      showTooltip = true,
      showTotal = true,
      onValueChange,
      ...props
    },
    ref
  ) => {
    const [selected, setSelected] = useState();
    const [keyboardIndex, setKeyboardIndex] = useState();
    const instructionId = useId();
    const selectSlice = (position, event) => {
      event?.stopPropagation();
      const next = selected === position ? undefined : position;
      setSelected(next);
      onValueChange?.(next === undefined ? null : { eventType: 'slice', ...data[position] });
    };
    const config = createChartConfig(
      data.map((item) => item[index]),
      colors
    );
    const chartData = data.map((item) => ({
      ...item,
      fill: `var(${chartColorVariable(item[index])})`,
      color: `var(${chartColorVariable(item[index])})`
    }));
    if (!data.length)
      return (
        <div ref={ref} className={cn('h-40 w-full', className)} {...props}>
          <ChartEmpty />
        </div>
      );
    return (
      <ChartContainer
        ref={ref}
        config={config}
        className={cn('h-40', className)}
        {...props}
        onFocusCapture={(event) => {
          props.onFocusCapture?.(event);
          if (
            event.target.getAttribute('role') === 'application' &&
            event.target.matches(':focus-visible')
          )
            setKeyboardIndex(0);
        }}
        onBlurCapture={(event) => {
          props.onBlurCapture?.(event);
          if (event.target.getAttribute('role') === 'application') setKeyboardIndex(undefined);
        }}
        onPointerMove={(event) => {
          props.onPointerMove?.(event);
          setKeyboardIndex(undefined);
        }}
        onKeyDownCapture={(event) => {
          props.onKeyDownCapture?.(event);
          if (event.defaultPrevented || event.target.getAttribute('role') !== 'application') return;
          if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
            event.preventDefault();
            event.stopPropagation();
            setKeyboardIndex((position) =>
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? data.length - 1
                  : ((position ?? 0) + (event.key === 'ArrowRight' ? 1 : -1) + data.length) %
                    data.length
            );
          } else if (event.key === 'Escape') {
            setKeyboardIndex(undefined);
            if (onValueChange) {
              setSelected(undefined);
              onValueChange(null);
            }
          } else if (onValueChange && ['Enter', ' '].includes(event.key)) {
            event.preventDefault();
            selectSlice(keyboardIndex ?? 0, event);
          }
        }}
        overlay={
          <>
            <span id={instructionId} className="sr-only">
              Use left and right arrows to inspect slices.
              {onValueChange ? ' Press Enter to select and Escape to clear.' : ''}
            </span>
            {keyboardIndex !== undefined && chartData[keyboardIndex] && (
              <div
                data-slot="chart-keyboard-tooltip"
                role="status"
                className="pointer-events-none absolute right-0 top-0 z-20"
              >
                {showTooltip ? (
                  <ChartTooltipContent
                    active
                    hideLabel
                    valueFormatter={valueFormatter}
                    payload={[
                      {
                        name: chartData[keyboardIndex][index],
                        value: chartData[keyboardIndex][category],
                        payload: chartData[keyboardIndex]
                      }
                    ]}
                  />
                ) : (
                  <span className="sr-only">
                    {chartData[keyboardIndex][index]}:{' '}
                    {valueFormatter(chartData[keyboardIndex][category])}
                  </span>
                )}
              </div>
            )}
          </>
        }
      >
        <PieChart
          accessibilityLayer
          aria-describedby={instructionId}
          aria-label={props['aria-label'] || `${index} distribution chart`}
          margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
          onClick={
            onValueChange && selected !== undefined
              ? () => {
                  setSelected(undefined);
                  onValueChange(null);
                }
              : undefined
          }
        >
          {showTotal && (
            <text
              className="pointer-events-none fill-secondary-foreground"
              x="50%"
              y="50%"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {valueFormatter(data.reduce((sum, item) => sum + item[category], 0))}
            </text>
          )}
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            startAngle={90}
            endAngle={-270}
            innerRadius="75%"
            outerRadius="100%"
            stroke=""
            strokeLinejoin="round"
            className={cn(
              'stroke-background outline-hidden',
              onValueChange ? 'cursor-pointer' : 'cursor-default'
            )}
            dataKey={category}
            nameKey={index}
            isAnimationActive={false}
            shape={(entry) => (
              <Sector
                {...entry}
                opacity={
                  (keyboardIndex ?? selected) !== undefined &&
                  (keyboardIndex ?? selected) !== entry.index
                    ? 0.3
                    : 1
                }
              />
            )}
            onClick={
              onValueChange
                ? (entry, position, event) => {
                    selectSlice(position, event);
                  }
                : undefined
            }
          />
          <ChartTooltip
            active={keyboardIndex !== undefined ? false : undefined}
            wrapperStyle={{ outline: 'none' }}
            isAnimationActive={false}
            content={
              showTooltip ? (
                <ChartTooltipContent hideLabel valueFormatter={valueFormatter} />
              ) : (
                <></>
              )
            }
          />
        </PieChart>
      </ChartContainer>
    );
  }
);
DonutChart.displayName = 'DonutChart';
export { DonutChart };
