import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import DraftPreview from './DraftPreview';

const mockGetDraftPreview = vi.fn();

vi.mock('@/api/website', () => ({
  default: {
    getDraftPreview: (...args: unknown[]) => mockGetDraftPreview(...args),
  },
}));

vi.mock('@/builder/canvas/CanvasEngine', () => ({
  CanvasEngine: ({ children }: { children: React.ReactNode }) => <div data-testid="canvas-engine">{children}</div>,
}));

vi.mock('@/builder/canvas/CanvasViewport', () => ({
  CanvasViewport: ({ children }: { children: React.ReactNode }) => <div data-testid="canvas-viewport">{children}</div>,
}));

vi.mock('@/builder/canvas/CanvasRenderer', () => ({
  CanvasRenderer: ({ pageId }: { pageId: string }) => <div data-testid="canvas-renderer">Page: {pageId}</div>,
}));

vi.mock('@/builder/components/CanvasDnd', () => ({
  CanvasDndProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('DraftPreview page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the draft website name, page switcher, and canvas for a valid token', async () => {
    mockGetDraftPreview.mockResolvedValue({
      data: {
        data: {
          website: {
            id: 'site_1',
            name: 'Athena Demo Site',
            status: 'DRAFT',
            content: {
              activePageId: 'page_home',
              pages: [
                { id: 'page_home', name: 'Home', sections: [] },
                { id: 'page_about', name: 'About', sections: [] },
              ],
            },
          },
        },
      },
    });

    render(
      <MemoryRouter initialEntries={['/preview/valid-token-abc']}>
        <Routes>
          <Route path="/preview/:token" element={<DraftPreview />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(mockGetDraftPreview).toHaveBeenCalledWith('valid-token-abc');
    });

    expect(await screen.findByText('Athena Demo Site')).toBeInTheDocument();
    expect(document.title).toBe('Athena Demo Site — Draft Preview | Athena Web Studio');
    expect(screen.getByText('Draft Preview')).toBeInTheDocument();
    expect(screen.getByTestId('canvas-renderer')).toHaveTextContent('Page: page_home');

    fireEvent.click(screen.getByRole('button', { name: 'About' }));
    expect(screen.getByTestId('canvas-renderer')).toHaveTextContent('Page: page_about');
  });

  it('shows an error state when the preview token is invalid or expired', async () => {
    mockGetDraftPreview.mockRejectedValue({
      response: { status: 401, data: { message: 'Invalid or expired draft preview link' } },
    });

    render(
      <MemoryRouter initialEntries={['/preview/bad-token']}>
        <Routes>
          <Route path="/preview/:token" element={<DraftPreview />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Draft preview unavailable')).toBeInTheDocument();
    expect(screen.getByText('This draft preview link is invalid or has expired.')).toBeInTheDocument();
  });
});
