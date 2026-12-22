import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { DraftPreviewShareButton } from './DraftPreviewShareButton';

const mockCreateDraftPreviewLink = vi.fn();

vi.mock('@/api/website', () => ({
  default: {
    createDraftPreviewLink: (...args: unknown[]) => mockCreateDraftPreviewLink(...args),
  },
}));

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

describe('DraftPreviewShareButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('generates and displays a draft preview URL when opened', async () => {
    mockCreateDraftPreviewLink.mockResolvedValue({
      data: {
        token: 'signed-preview-token-123',
        expiresAt: '2026-12-29T00:00:00.000Z',
      },
    });

    render(
      <TooltipProvider>
        <DraftPreviewShareButton websiteId="site_42" />
      </TooltipProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Share Draft Preview' }));

    await waitFor(() => {
      expect(mockCreateDraftPreviewLink).toHaveBeenCalledWith('site_42');
    });

    const input = await screen.findByLabelText('Draft preview URL');
    expect((input as HTMLInputElement).value).toContain('/preview/signed-preview-token-123');
  });

  it('shows an error message and retry button when link generation fails', async () => {
    mockCreateDraftPreviewLink.mockRejectedValueOnce(new Error('Network error'));

    render(
      <TooltipProvider>
        <DraftPreviewShareButton websiteId="site_42" />
      </TooltipProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Share Draft Preview' }));

    expect(await screen.findByText('Network error')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
