// src/components/DashBoardBarList.jsx

import { useState } from 'react';
import { BarList } from '../ui/bar-list';
import { Card } from '../ui/card';

import NoDataPlaceholder from '../NoDataPlaceholder.jsx';

const valueFormatter = (number) => `${Intl.NumberFormat('us').format(number).toString()}`;

export default function DashBoardBarList({ title, data, toggleable = true }) {
  const [extended, setExtended] = useState(true);
  // If toggleable is false, always show extended content.
  const showExtended = toggleable ? extended : true;

  // Transform data from { path, count } to { name, value }
  const transformedData = data
    ? data.map((item) => ({
        name:
          item.p95_response_time != null
            ? `${item.path} (P95: ${item.p95_response_time} ms)`
            : item.path,
        value: item.count
      }))
    : [];

  const hasData = transformedData.length > 0;

  return (
    <Card className="mt-4 rounded-inspectr-small p-2">
      <div className="flex items-center justify-between border-b border-inspectr-border p-3 dark:border-dark-inspectr-border">
        <p className="font-medium text-inspectr-content-strong dark:text-dark-inspectr-content-strong">
          {title}
        </p>
        <p className="text-inspectr-label font-medium uppercase text-inspectr-content dark:text-dark-inspectr-content">
          Totals
        </p>
      </div>
      <div className={`overflow-hidden p-6 ${showExtended ? '' : 'max-h-[260px]'}`}>
        {hasData ? (
          <BarList data={transformedData} valueFormatter={valueFormatter} />
        ) : (
          <NoDataPlaceholder className="min-h-[150px]" />
        )}
      </div>
      {toggleable && hasData && (
        <div
          className={`flex justify-center ${
            extended
              ? 'px-6 pb-6'
              : 'absolute inset-x-0 bottom-0 rounded-b-inspectr-default bg-gradient-to-t from-inspectr-background to-transparent py-7 dark:from-dark-inspectr-background'
          }`}
        >
          <button
            className="flex items-center justify-center rounded-inspectr-small border border-inspectr-border bg-inspectr-background px-2.5 py-2 text-inspectr-default font-medium text-inspectr-content-strong shadow-inspectr-input hover:bg-inspectr-background-muted dark:border-dark-inspectr-border dark:bg-dark-inspectr-background dark:text-dark-inspectr-content-strong dark:shadow-dark-inspectr-input hover:dark:bg-dark-inspectr-background-muted"
            onClick={() => setExtended(!extended)}
          >
            {extended ? 'Show less' : 'Show more'}
          </button>
        </div>
      )}
    </Card>
  );
}
