import { createContext, useContext } from 'react';
import type { BuilderDragData } from '@/builder/dnd';
import type { CalculatedDrop } from '@/builder/canvas/drop';
import type { AlignmentGuide } from '@/builder/canvas/guides';

export interface CanvasDndState {
  isDragging: boolean;
  active: BuilderDragData | null;
  dropIndicator: CalculatedDrop | null;
  dropValid: boolean;
  dropGuides: AlignmentGuide[];
}

export const CanvasDndContext = createContext<CanvasDndState>({
  isDragging: false,
  active: null,
  dropIndicator: null,
  dropValid: true,
  dropGuides: [],
});

export function useCanvasDndState() {
  return useContext(CanvasDndContext);
}
