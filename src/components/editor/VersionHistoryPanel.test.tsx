/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { VersionHistoryPanel } from './VersionHistoryPanel';

vi.mock('@/contexts/BuilderContext', () => ({
  useBuilder: () => ({ state: { activeWebsite: { id: 'site-1' } } }),
}));

vi.mock('@/store/useBuilderStore', () => ({
  default: () => ({
    getActiveWebsite: () => null,
    updateWebsite: vi.fn(),
    setActivePage: vi.fn(),
  }),
}));

vi.mock('@/api/website', () => ({
  default: {
    getVersions: vi.fn().mockResolvedValue({
      data: {
        versions: [
          {
            id: 'pub-1',
            kind: 'published',
            label: 'Published 2027-01-02T07:00:00.000Z',
            createdAt: '2027-01-02T07:00:00.000Z',
            snapshot: { pages: [{}], activePageId: null, templateId: 'blank' },
          },
          {
            id: 'draft-1',
            kind: 'draft',
            label: 'Current Draft',
            createdAt: '2026-12-01T07:00:00.000Z',
            updatedAt: '2027-01-02T08:15:00.000Z',
            snapshot: { pages: [{}], activePageId: null, templateId: 'blank' },
          },
        ],
      },
    }),
  },
}));

describe('WS-RT-079 version history timestamps', () => {
  it('hides a raw published ISO label and shows the draft updated time', async () => {
    render(<VersionHistoryPanel />);
    await waitFor(() => {
      expect(screen.getByText('Published')).toBeInTheDocument();
    });
    expect(screen.queryByText(/Published 2027-01-02T/)).not.toBeInTheDocument();
    expect(screen.getByText('Current Draft')).toBeInTheDocument();
    expect(screen.getAllByText(/2 Jan 2027|Jan 2, 2027/).length).toBeGreaterThan(0);
  });
});
