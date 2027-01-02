/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Pricing from './Pricing';

describe('WS-RT-034 pricing billing labels', () => {
  it('shows Billed monthly after Monthly Billing is selected', () => {
    render(
      <MemoryRouter>
        <Pricing />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Monthly Billing' }));
    expect(screen.getAllByText('Billed monthly').length).toBeGreaterThan(0);
    expect(screen.queryByText(/Billed annually/i)).not.toBeInTheDocument();
  });
});
