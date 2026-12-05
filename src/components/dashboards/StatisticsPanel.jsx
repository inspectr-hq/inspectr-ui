import React, { useId } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/card';
import '../../styles/statistics.css';

export default function StatisticsPanel({ title, description, controls, children, caption }) {
  const id = useId();
  return (
    <Card className="statistics-panel" aria-labelledby={id}>
      <CardHeader className="statistics-panel-header">
        <div>
          <CardTitle id={id}>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {controls}
      </CardHeader>
      <CardContent className="statistics-panel-content">
        {children}
        {caption && <p className="statistics-caption">{caption}</p>}
      </CardContent>
    </Card>
  );
}

export function StatisticsSection({ title, description, children, columns = 2 }) {
  const id = useId();
  return (
    <section className="statistics-section" aria-labelledby={id}>
      <header>
        <h2 id={id}>{title}</h2>
        {description && <p>{description}</p>}
      </header>
      <div className="statistics-grid" data-columns={columns}>
        {children}
      </div>
    </section>
  );
}
