import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InspectionGroup, InspectionSection } from '../../src/components/ui/inspection-section';
import { Button } from '../../src/components/ui/button';

describe('design system inspection patterns', () => {
  it('expands siblings independently and retains an entered value while collapsed', async () => {
    const user = userEvent.setup();
    render(
      <InspectionGroup>
        <InspectionSection title="Headers">
          <input aria-label="Header note" />
        </InspectionSection>
        <InspectionSection title="Body">
          <p>Body payload</p>
        </InspectionSection>
      </InspectionGroup>
    );
    await user.type(screen.getByRole('textbox', { name: 'Header note' }), 'Keep this note');
    await user.click(screen.getByRole('button', { name: 'Headers' }));
    expect(screen.getByRole('button', { name: 'Headers' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    expect(screen.getByRole('button', { name: 'Body' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Body payload')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Headers' }));
    expect(screen.getByRole('textbox', { name: 'Header note' })).toHaveValue('Keep this note');
  });

  it('keeps section actions separate from the disclosure', async () => {
    const user = userEvent.setup();
    let copies = 0;
    render(
      <InspectionSection
        title="Body"
        actions={
          <Button
            onClick={() => {
              copies += 1;
            }}
          >
            Copy payload
          </Button>
        }
      >
        <p>Captured body</p>
      </InspectionSection>
    );
    await user.click(screen.getByRole('button', { name: 'Copy payload' }));
    expect(copies).toBe(1);
    expect(screen.getByRole('button', { name: 'Body' })).toHaveAttribute('aria-expanded', 'true');
    screen.getByRole('button', { name: 'Body' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Body' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('preserves explicit submit actions in forms', async () => {
    const user = userEvent.setup();
    let submissions = 0;
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submissions += 1;
        }}
      >
        <Button type="submit">Save configuration</Button>
      </form>
    );
    await user.click(screen.getByRole('button', { name: 'Save configuration' }));
    expect(submissions).toBe(1);
  });
});
