/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import useBuilderStore from '@/store/useBuilderStore';
import { DesignSystemPanel } from './DesignSystemPanel';
import { requestDesignSection } from './designFocus';

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: vi.fn() }),
  toast: vi.fn(),
}));

describe('WS-QA-11 (WS-023): Switch Palette and Global FX open their own panels', () => {
  beforeEach(() => {
    useBuilderStore.setState({
      activeWebsiteId: 'w-ds',
      activePageId: 'p-ds',
      websites: [
        { id: 'w-ds', name: 'Design Site', status: 'Draft', pages: [{ id: 'p-ds', name: 'Home', slug: '/', sections: [], globalStyles: {} }] },
      ] as any,
    });
  });

  it('opens on Global FX when the request came before the panel mounted', () => {
    requestDesignSection('fx');
    render(<DesignSystemPanel />);
    expect(screen.getByTestId('design-panel-title')).toHaveTextContent('Global FX & Surfaces');
    expect(screen.getByText('Surface & FX Controls')).toBeInTheDocument();
    expect(screen.queryByText('Color Palettes')).not.toBeInTheDocument();
  });

  it('switches to the palettes view when Switch Palette is pressed with the panel open', () => {
    render(<DesignSystemPanel />);
    expect(screen.getByTestId('design-panel-title')).toHaveTextContent('Design System');
    act(() => requestDesignSection('palettes'));
    expect(screen.getByTestId('design-panel-title')).toHaveTextContent('Switch Palette');
    expect(screen.getByText('Color Palettes')).toBeInTheDocument();
    expect(screen.queryByText('Surface & FX Controls')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /all design settings/i }));
    expect(screen.getByTestId('design-panel-title')).toHaveTextContent('Design System');
    expect(screen.getByText('Color Palettes')).toBeInTheDocument();
    expect(screen.getByText('Surface & FX Controls')).toBeInTheDocument();
  });
});
