import { forwardRef } from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/components/ui/badge';
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyMedia
} from '@/components/ui/empty';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';
import { pretty } from '@/fixtures';
import { toast } from 'sonner';
export const IconButton = forwardRef(function IconButton(
  { label, icon: Icon, className, variant = 'outline', children, ...props },
  ref
) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          ref={ref}
          variant={variant}
          size="icon"
          aria-label={label}
          className={className}
          {...props}
        >
          <Icon />
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
});
export function Status({ value }) {
  return (
    <Badge
      variant="secondary"
      className={cn('http-status', value >= 400 ? 'is-error' : 'is-success')}
    >
      {value}
    </Badge>
  );
}
export function EmptyState({ title, description }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Inbox />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
export async function copyText(text, message = 'Copied to clipboard') {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch {
    toast.error('Clipboard unavailable', {
      description: 'Your browser did not allow clipboard access.'
    });
  }
}
export function download(value, name) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function tokens(line) {
  return line
    .split(/("(?:\\.|[^"\\])*"\s*:|"(?:\\.|[^"\\])*"|\b(?:true|false|null|-?\d+(?:\.\d+)?)\b)/g)
    .filter(Boolean)
    .map((token, i) => (
      <span
        key={i}
        className={
          token.trim().endsWith(':')
            ? 'code-key'
            : token.startsWith('"')
              ? 'code-string'
              : /^(true|false|null|-?\d)/.test(token)
                ? 'code-number'
                : undefined
        }
      >
        {token}
      </span>
    ));
}
export function CodeSurface({ value }) {
  const source = pretty(value);
  if (source == null) return <p className="empty-body">This request has no body.</p>;
  return (
    <div className="code-surface" tabIndex={0} aria-label="Payload source">
      {source.split('\n').map((line, i) => (
        <div className="code-line" key={i}>
          <span className="line-number" aria-hidden="true">
            {i + 1}
          </span>
          <code>{tokens(line)}</code>
        </div>
      ))}
    </div>
  );
}
