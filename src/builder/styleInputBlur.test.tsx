/**
 * @vitest-environment happy-dom
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { createBlankCanvasSection } from './defaults';
import { CanvasProperties } from './components/CanvasProperties';
import useBuilderStore from '@/store/useBuilderStore';

vi.mock('@/api/website', () => ({
  default: {
    getWebsiteById: vi.fn(),
    updateWebsite: vi.fn(),
  },
}));

function seedMobileSection() {
  const section = createBlankCanvasSection('page-1', 0);
  section.styles = { ...section.styles, width: '100%', padding: '24px' };
  useBuilderStore.getState().resetWorkspace();
  useBuilderStore.setState({
    activeWebsiteId: 'site-1',
    activePageId: 'page-1',
    websites: [
      {
        id: 'site-1',
        name: 'Sample Site',
        status: 'Draft',
        pages: [{ id: 'page-1', name: 'Home', slug: '/', sections: [section] }],
      },
    ] as never,
    editor: {
      ...useBuilderStore.getState().editor,
      device: 'mobile',
      selectedNodeId: section.id,
      selectedNodeIds: [section.id],
      selectedKind: 'section',
    },
  });
  return section;
}

function readSection(sectionId: string) {
  const page = useBuilderStore.getState().getActivePage();
  return (page?.sections || []).find((section) => section.id === sectionId) as {
    styles?: { width?: string; padding?: string };
    responsiveStyles?: { mobile?: { width?: string; padding?: string } };
  };
}

describe('StyleInput blur saves', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useBuilderStore.getState().resetWorkspace();
  });

  it('does not write a mobile override when Width or Padding is blurred with no edit', () => {
    const section = seedMobileSection();
    render(<CanvasProperties />);

    const widthInput = screen.getByPlaceholderText('100%');
    fireEvent.focus(widthInput);
    fireEvent.blur(widthInput);

    const paddingInput = screen.getByPlaceholderText('24px');
    fireEvent.focus(paddingInput);
    fireEvent.blur(paddingInput);

    const saved = readSection(section.id);
    expect(saved.responsiveStyles?.mobile?.width).toBeUndefined();
    expect(saved.responsiveStyles?.mobile?.padding).toBeUndefined();
    expect(saved.styles?.width).toBe('100%');
    expect(saved.styles?.padding).toBe('24px');
  });

  it('still saves a mobile Width change after the value is edited', () => {
    const section = seedMobileSection();
    render(<CanvasProperties />);

    const widthInput = screen.getByPlaceholderText('100%');
    fireEvent.focus(widthInput);
    fireEvent.change(widthInput, { target: { value: '80%' } });
    fireEvent.blur(widthInput);

    expect(readSection(section.id).responsiveStyles?.mobile?.width).toBe('80%');
  });

  it('still normalizes and saves a bare Width number on blur', () => {
    const section = seedMobileSection();
    render(<CanvasProperties />);

    const widthInput = screen.getByPlaceholderText('100%');
    fireEvent.focus(widthInput);
    fireEvent.change(widthInput, { target: { value: '90' } });
    fireEvent.blur(widthInput);

    expect(readSection(section.id).responsiveStyles?.mobile?.width).toBe('90px');
  });
});
