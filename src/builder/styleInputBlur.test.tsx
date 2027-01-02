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

function seedSection(options?: { device?: 'desktop' | 'tablet' | 'mobile'; width?: string }) {
  const section = createBlankCanvasSection('page-1', 0);
  section.styles = { ...section.styles, width: options?.width ?? '100%', padding: '24px' };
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
      device: options?.device ?? 'mobile',
      selectedNodeId: section.id,
      selectedNodeIds: [section.id],
      selectedKind: 'section',
    },
  });
  return section;
}

function seedMobileSection() {
  return seedSection({ device: 'mobile', width: '100%' });
}

function readSection(sectionId: string) {
  const page = useBuilderStore.getState().getActivePage();
  return (page?.sections || []).find((section) => section.id === sectionId) as {
    styles?: { width?: string; padding?: string };
    responsiveStyles?: { mobile?: { width?: string; padding?: string }; tablet?: { width?: string } };
  };
}

function readWidth(sectionId: string, device: 'desktop' | 'tablet' | 'mobile') {
  const saved = readSection(sectionId);
  if (device === 'desktop') return saved.styles?.width;
  return saved.responsiveStyles?.[device]?.width ?? saved.styles?.width;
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

  it('saves 100px after clearing Width and retyping 100', () => {
    const section = seedSection({ device: 'desktop', width: '100px' });
    render(<CanvasProperties />);

    const widthInput = screen.getByDisplayValue('100px');
    fireEvent.focus(widthInput);
    fireEvent.change(widthInput, { target: { value: '' } });
    fireEvent.change(widthInput, { target: { value: '100' } });
    fireEvent.keyDown(widthInput, { key: 'Enter' });

    expect(readWidth(section.id, 'desktop')).toBe('100px');
  });

  it('saves 100px on mobile after clearing Width and retyping 100', () => {
    const section = seedSection({ device: 'mobile', width: '100px' });
    render(<CanvasProperties />);

    const widthInput = screen.getByDisplayValue('100px');
    fireEvent.focus(widthInput);
    fireEvent.change(widthInput, { target: { value: '' } });
    fireEvent.change(widthInput, { target: { value: '100' } });
    fireEvent.blur(widthInput);

    expect(readSection(section.id).responsiveStyles?.mobile?.width).toBe('100px');
  });

  it('saves 100px after Width goes from 100px to 80% to 100', () => {
    const section = seedSection({ device: 'desktop', width: '100px' });
    render(<CanvasProperties />);

    const widthInput = screen.getByDisplayValue('100px');
    fireEvent.focus(widthInput);
    fireEvent.change(widthInput, { target: { value: '80%' } });
    fireEvent.change(widthInput, { target: { value: '100' } });
    fireEvent.blur(widthInput);

    expect(readWidth(section.id, 'desktop')).toBe('100px');
  });

  it('restores an original calc Width after it was cleared and retyped', () => {
    const desktop = seedSection({ device: 'desktop', width: 'calc(100% - 24px)' });
    const { unmount } = render(<CanvasProperties />);

    const desktopWidth = screen.getByDisplayValue('calc(100% - 24px)');
    fireEvent.focus(desktopWidth);
    fireEvent.change(desktopWidth, { target: { value: '' } });
    fireEvent.change(desktopWidth, { target: { value: 'calc(100% - 24px)' } });
    fireEvent.blur(desktopWidth);

    expect(readWidth(desktop.id, 'desktop')).toBe('calc(100% - 24px)');
    unmount();

    const mobile = seedSection({ device: 'mobile', width: 'calc(100% - 24px)' });
    render(<CanvasProperties />);

    const mobileWidth = screen.getByDisplayValue('calc(100% - 24px)');
    fireEvent.focus(mobileWidth);
    fireEvent.change(mobileWidth, { target: { value: '' } });
    fireEvent.change(mobileWidth, { target: { value: 'calc(100% - 24px)' } });
    fireEvent.blur(mobileWidth);

    expect(readSection(mobile.id).responsiveStyles?.mobile?.width).toBe('calc(100% - 24px)');
  });
});
