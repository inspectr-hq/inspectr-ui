import React, { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription
} from '../../src/components/ui/dialog';
import { Popover, PopoverTrigger, PopoverContent } from '../../src/components/ui/popover';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem
} from '../../src/components/ui/dropdown-menu';
import { Switch } from '../../src/components/ui/switch';
import { InspectrTheme } from '../../src/components/ui/theme';
import ConfigurationDialog from '../../src/components/ui/configuration-dialog';

describe('shared overlay interaction contracts', () => {
  it('retains the external opener after a busy controlled dialog refuses dismissal and rerenders', async () => {
    const user = userEvent.setup();
    function Editor({ busy }) {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open busy editor</button>
          <ConfigurationDialog
            open={open}
            dismissible={!busy}
            title="Busy editor"
            onClose={() => setOpen(false)}
          >
            <input aria-label="Rule name" />
          </ConfigurationDialog>
        </>
      );
    }
    const view = render(<Editor busy />);
    await user.click(screen.getByRole('button', { name: 'Open busy editor' }));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Busy editor' })).toBeVisible();
    view.rerender(<Editor busy={false} />);
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Open busy editor' })).toHaveFocus()
    );
  });

  it('keeps a nested popup accessible inside a modal and restores focus one layer at a time', async () => {
    const user = userEvent.setup();
    render(
      <InspectrTheme theme="dark" themeConfig={{ tokens: { accentPrimary: '#cc88ff' } }}>
        <Dialog>
          <DialogTrigger>Open editor</DialogTrigger>
          <DialogContent>
            <DialogTitle>Editor</DialogTitle>
            <DialogDescription>Configure this operation.</DialogDescription>
            <Popover>
              <PopoverTrigger>Choose value</PopoverTrigger>
              <PopoverContent aria-label="Value picker">
                <input aria-label="Search values" />
              </PopoverContent>
            </Popover>
          </DialogContent>
        </Dialog>
      </InspectrTheme>
    );
    await user.click(screen.getByRole('button', { name: 'Open editor' }));
    await user.click(screen.getByRole('button', { name: 'Choose value' }));
    const search = screen.getByRole('textbox', { name: 'Search values' });
    expect(search).toHaveFocus();
    expect(search.closest('[aria-hidden="true"]')).toBeNull();
    const theme = search.closest('.inspectr-theme');
    expect(theme).toHaveAttribute('data-theme', 'dark');
    expect(theme.style.getPropertyValue('--inspectr-accent-primary')).toBe('#cc88ff');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Editor' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Choose value' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open editor' })).toHaveFocus();
  });

  it('supports keyboard menu selection, disabled targets and trigger focus restoration', async () => {
    const user = userEvent.setup();
    const original = vi.fn();
    const unavailable = vi.fn();
    render(
      <DropdownMenu>
        <DropdownMenuTrigger>Replay targets</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={original}>Replay to host</DropdownMenuItem>
            <DropdownMenuItem disabled onSelect={unavailable}>
              Replay via proxy
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    await user.tab();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('menuitem', { name: 'Replay via proxy' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    await user.keyboard('{Home}{Enter}');
    expect(original).toHaveBeenCalledOnce();
    expect(unavailable).not.toHaveBeenCalled();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Replay targets' })).toHaveFocus();
  });

  it('retains the controlled switch API, label association and form value', async () => {
    const user = userEvent.setup();
    function Form() {
      const [checked, setChecked] = useState(false);
      return (
        <form aria-label="Rule settings">
          <label htmlFor="active">Rule is active</label>
          <Switch
            id="active"
            name="active"
            value="yes"
            checked={checked}
            onCheckedChange={setChecked}
          />
        </form>
      );
    }
    render(<Form />);
    await user.click(screen.getByText('Rule is active'));
    expect(screen.getByRole('switch', { name: 'Rule is active' })).toBeChecked();
    expect(new FormData(screen.getByRole('form')).get('active')).toBe('yes');
  });

  it('prevents Escape and backdrop dismissal while a configuration dialog is not dismissible', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const view = render(
      <ConfigurationDialog open dismissible={false} title="Saving rule" onClose={onClose}>
        Saving…
      </ConfigurationDialog>
    );
    await user.keyboard('{Escape}');
    await user.click(
      screen
        .getByRole('dialog', { name: 'Saving rule' })
        .ownerDocument.querySelector('[data-slot="dialog-overlay"]')
    );
    expect(onClose).not.toHaveBeenCalled();
    expect(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' })
    ).toBeDisabled();
    view.rerender(
      <ConfigurationDialog open title="Saving rule" onClose={onClose}>
        Ready
      </ConfigurationDialog>
    );
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });
});
