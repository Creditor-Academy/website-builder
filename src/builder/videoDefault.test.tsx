import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createVideoElement } from './defaults';
import { CanvasElementView } from './components/CanvasPrimitives';

describe('WS-NEW-02 default Video element', () => {
  it('does not start with the Rickroll music video URL', () => {
    const el = createVideoElement('col-1', 0);
    expect(el.content.url).toBe('');
    expect(String(el.content.url)).not.toContain('dQw4w9WgXcQ');
  });

  it('renders a clean placeholder instead of an empty video tag when url is blank', () => {
    const el = createVideoElement('col-1', 0);
    render(<CanvasElementView element={el} css={{}} editingCanvas />);
    expect(screen.getByText('Add a video URL')).toBeInTheDocument();
  });
});
