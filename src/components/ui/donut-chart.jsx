import React, { useState } from 'react';
import { Pie, PieChart, Sector, Tooltip } from 'recharts';
import {
  ChartContainer,
  ChartEmpty,
  ChartTooltipContent,
  chartColors,
  createChartConfig,
  numberFormatter
} from './chart';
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
      onValueChange,
      ...props
    },
    ref
  ) => {
    const [selected, setSelected] = useState();
    const config = createChartConfig(
      data.map((item) => item[index]),
      colors
    );
    const chartData = data.map((item) => ({
      ...item,
      fill: config[item[index]].color,
      color: config[item[index]].color
    }));
    if (!data.length)
      return (
        <div ref={ref} className={cn('h-40 w-full', className)} {...props}>
          <ChartEmpty />
        </div>
      );
    return (
      <ChartContainer ref={ref} config={config} className={cn('h-40', className)} {...props}>
        <PieChart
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
          <text
            className="fill-secondary-foreground"
            x="50%"
            y="50%"
            textAnchor="middle"
            dominantBaseline="middle"
          >
            {valueFormatter(data.reduce((sum, item) => sum + item[category], 0))}
          </text>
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
            activeIndex={selected}
            inactiveShape={(entry) => <Sector {...entry} opacity={0.3} />}
            onClick={
              onValueChange
                ? (entry, position, event) => {
                    event.stopPropagation();
                    const next = selected === position ? undefined : position;
                    setSelected(next);
                    onValueChange(
                      next === undefined ? null : { eventType: 'slice', ...data[position] }
                    );
                  }
                : undefined
            }
          />
          <Tooltip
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
