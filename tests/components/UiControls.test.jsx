import React, { useState } from 'react';
import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '@/components/ui/button';
import { Input } from '../../src/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../src/components/ui/tabs';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem
} from '../../src/components/ui/select';

const originalScrollIntoView = HTMLElement.prototype.scrollIntoView;
beforeAll(() => {
  // jsdom has no scrolling; real menu layout is covered by browser workflows.
  HTMLElement.prototype.scrollIntoView = vi.fn();
});
afterAll(() => {
  if (originalScrollIntoView) HTMLElement.prototype.scrollIntoView = originalScrollIntoView;
  else delete HTMLElement.prototype.scrollIntoView;
});

describe('owned UI interaction contracts', () => {
  it('keeps disabled buttons out of the tab sequence and prevents activation', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <>
        <Button disabled onClick={onClick}>
          Unavailable
        </Button>
        <Button>Next</Button>
      </>
    );
    await user.tab();
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Unavailable' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('composes a single link without nesting an extra interactive element', () => {
    const ref = React.createRef();
    render(
      <Button asChild ref={ref}>
        <a href="#history">History</a>
      </Button>
    );
    expect(screen.getByRole('link', { name: 'History' })).toBe(ref.current);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('accepts native controlled input and form attributes', async () => {
    const user = userEvent.setup();
    function Field() {
      const [value, setValue] = useState('');
      return (
        <Input
          aria-label="API endpoint"
          name="endpoint"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      );
    }
    render(<Field />);
    await user.type(
      screen.getByRole('textbox', { name: 'API endpoint' }),
      'https://api.example.test'
    );
    expect(screen.getByRole('textbox')).toHaveValue('https://api.example.test');
    expect(screen.getByRole('textbox')).toHaveAttribute('name', 'endpoint');
  });

  it('moves controlled tabs by keyboard while retaining inactive content', async () => {
    const user = userEvent.setup();
    function Panels() {
      const [value, setValue] = useState('request');
      return (
        <Tabs value={value} onValueChange={setValue}>
          <TabsList aria-label="Operation details">
            <TabsTrigger value="request">Request</TabsTrigger>
            <TabsTrigger value="response">Response</TabsTrigger>
          </TabsList>
          <TabsContent value="request">Request payload</TabsContent>
          <TabsContent value="response">Response payload</TabsContent>
        </Tabs>
      );
    }
    render(<Panels />);
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Response' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Response payload')).toHaveAttribute('data-state', 'active');
    expect(screen.getByText('Request payload')).toHaveAttribute('data-state', 'inactive');
  });

  it('selects by keyboard and returns focus to the trigger on Escape', async () => {
    const user = userEvent.setup();
    function Period() {
      const [value, setValue] = useState('day');
      return (
        <Select value={value} onValueChange={setValue}>
          <SelectTrigger aria-label="Period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="day">Daily</SelectItem>
              <SelectItem value="week">Weekly</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      );
    }
    render(<Period />);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await user.keyboard('{End}{Enter}');
    expect(screen.getByRole('combobox', { name: 'Period' })).toHaveTextContent('Weekly');
    await user.keyboard('{Enter}{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Period' })).toHaveFocus();
  });
});
