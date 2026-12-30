import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FooterVariant } from './FooterVariants';

vi.mock('./footerChrome', () => ({
  FooterLinkHit: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  MovablePiece: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useFooterLinkOpen: () => () => {},
}));

describe('WS3D-11 footer text contrast', () => {
  it('renders footer description, column title, and copyright at >= 0.9 opacity', () => {
    render(
      <FooterVariant
        variant="mega"
        config={{
          logo: { text: 'Athena Studio' },
          description: 'Build modern websites without code.',
          copyright: '© 2026 Athena Studio. All rights reserved.',
          columns: [
            {
              id: 'c1',
              title: 'Product',
              links: [{ id: 'l1', label: 'Features', href: '/features' }],
            },
          ],
          socialLinks: [],
        }}
        isEditing={false}
        onUpdate={() => {}}
        textColor="#f8fafc"
        backgroundColor="#0a0a0f"
        onLinkClick={() => {}}
      />,
    );

    const description = screen.getByText('Build modern websites without code.');
    const colTitle = screen.getByText('Product');
    const copyright = screen.getByText('© 2026 Athena Studio. All rights reserved.');

    expect(Number(description.style.opacity)).toBeGreaterThanOrEqual(0.9);
    expect(Number(colTitle.style.opacity)).toBeGreaterThanOrEqual(0.9);
    expect(Number(copyright.style.opacity)).toBeGreaterThanOrEqual(0.9);
  });
});
