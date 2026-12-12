import React from 'react';
import { cn } from '../../lib/utils';

const Table = React.forwardRef(({ className, ...props }, ref) => (
  <div data-slot="table-container" className={cn('overflow-auto', className)}>
    <table
      ref={ref}
      data-slot="table"
      className="w-full font-sans text-ui text-foreground"
      {...props}
    />
  </div>
));
Table.displayName = 'Table';
const TableHeader = React.forwardRef(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={cn('bg-heading-surface text-left text-secondary-foreground', className)}
    {...props}
  />
));
TableHeader.displayName = 'TableHeader';
const TableBody = React.forwardRef(({ className, ...props }, ref) => (
  <tbody ref={ref} className={cn('divide-y divide-border align-top', className)} {...props} />
));
TableBody.displayName = 'TableBody';
const TableRow = React.forwardRef(({ className, ...props }, ref) => (
  <tr ref={ref} className={cn(className)} {...props} />
));
TableRow.displayName = 'TableRow';
const TableHead = React.forwardRef(({ className, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      'h-section whitespace-nowrap border-b border-border px-3 py-1 text-left text-caption font-semibold text-secondary-foreground',
      className
    )}
    {...props}
  />
));
TableHead.displayName = 'TableHead';
const TableCell = React.forwardRef(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn('h-row whitespace-nowrap px-3 py-2 text-left align-middle', className)}
    {...props}
  />
));
TableCell.displayName = 'TableCell';
export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell };
