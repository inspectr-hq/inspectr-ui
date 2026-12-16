import React, { useState } from 'react';
import { Button } from '../src/components/ui/button';
import { Input } from '../src/components/ui/input';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription
} from '../src/components/ui/dialog';
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription
} from '../src/components/ui/sheet';
import { Popover, PopoverTrigger, PopoverContent } from '../src/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem
} from '../src/components/ui/dropdown-menu';
import { Switch } from '../src/components/ui/switch';
import { InspectrTheme } from '../src/components/ui/theme';

export default { title: 'Foundation/Overlays', parameters: { layout: 'padded' } };

function Example({ theme, themeConfig }) {
  const [active, setActive] = useState(true);
  const [target, setTarget] = useState('host');
  const fields = (
    <div className="configuration-dialog-content flex flex-col gap-4">
      <label className="flex items-center justify-between gap-4">
        Active <Switch checked={active} onCheckedChange={setActive} />
      </label>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">Choose value</Button>
        </PopoverTrigger>
        <PopoverContent aria-label="Value picker" className="w-64">
          <Input aria-label="Search values" placeholder="Search values..." />
          <Button variant="ghost" className="mt-2">
            Example value
          </Button>
        </PopoverContent>
      </Popover>
    </div>
  );
  return (
    <InspectrTheme
      theme={theme}
      themeConfig={themeConfig}
      className="configuration-dialog-content flex flex-wrap gap-3 bg-background text-foreground"
    >
      <Dialog>
        <DialogTrigger asChild>
          <Button>Open dialog</Button>
        </DialogTrigger>
        <DialogContent data-size="compact">
          <header className="configuration-dialog-header">
            <div>
              <DialogTitle>Configuration</DialogTitle>
              <DialogDescription>
                Nested popovers retain this dialog's theme and focus boundary.
              </DialogDescription>
            </div>
          </header>
          {fields}
        </DialogContent>
      </Dialog>
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline">Open sheet</Button>
        </SheetTrigger>
        <SheetContent>
          <header className="operation-filter-header">
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>Shared side panel foundation.</SheetDescription>
          </header>
          {fields}
        </SheetContent>
      </Sheet>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">Replay targets</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={() => setTarget('host')}>Replay to host</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setTarget('proxy')}>
              Replay via proxy
            </DropdownMenuItem>
            <DropdownMenuItem disabled>Unavailable target</DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <output aria-label="Replay target">{target}</output>
    </InspectrTheme>
  );
}

export const Default = { render: () => <Example theme="system" /> };
export const CustomTheme = {
  render: () => (
    <Example
      theme="dark"
      themeConfig={{ tokens: { surfaceBackground: '#17202b', accentPrimary: '#cc88ff' } }}
    />
  )
};

export const TransformedHost = {
  render: () => (
    <div
      style={{
        transform: 'translateZ(0)',
        overflow: 'hidden',
        width: 640,
        maxWidth: '100%',
        height: 240
      }}
    >
      <Example theme="dark" />
    </div>
  )
};
