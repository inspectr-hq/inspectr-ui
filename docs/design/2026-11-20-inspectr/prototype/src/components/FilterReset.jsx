import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function FilterReset({ label, onClick }) {
  return (
    <Button
      variant="outline"
      size="sm"
      className="filter-section-reset"
      aria-label={'Reset ' + label}
      onClick={onClick}
    >
      <RotateCcw data-icon="inline-start" aria-hidden="true" />
      Reset
    </Button>
  );
}
