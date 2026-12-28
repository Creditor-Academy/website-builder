export type DeviceId = 'desktop' | 'tablet' | 'mobile';

export type NodeKind = 'page' | 'section' | 'container' | 'element' | 'navbar' | 'footer';

export const SCHEMA_VERSION = 2;

export const ZOOM_PRESETS = [25, 50, 75, 100, 125, 150, 200] as const;

export type ElementType =
  | 'text'
  | 'image'
  | 'button'
  | 'icon'
  | 'video'
  | 'divider'
  | 'form'
  | 'pdf'
  | 'html'
  | 'gallery'
  | 'social';

export type SectionKind = 'canvas' | 'prebuilt';

export type SaveStatus =
  | 'idle'
  | 'saving'
  | 'saved'
  | 'error'
  | 'publishing'
  | 'published'
  | 'publish-error';

export interface FreePosition {
  x: number;
  y: number;
  width?: number;
  height?: number;
  rotation?: number;
  zIndex?: number;
}

export interface CanvasStyles {
  width?: string;
  height?: string;
  minHeight?: string;
  minWidth?: string;
  maxWidth?: string;
  padding?: string;
  margin?: string;
  display?: string;
  flexDirection?: string;
  justifyContent?: string;
  alignItems?: string;
  alignSelf?: string;
  gap?: string;
  backgroundColor?: string;
  backgroundImage?: string;
  backgroundGradient?: string;
  backgroundSize?: string;
  backgroundPosition?: string;
  color?: string;
  headingColor?: string;
  paragraphColor?: string;
  labelColor?: string;
  accentColor?: string;
  cardBackgroundColor?: string;
  opacity?: number;
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: string | number;
  fontStyle?: string;
  textDecoration?: string;
  lineHeight?: string;
  letterSpacing?: string;
  textAlign?: string;
  whiteSpace?: 'normal' | 'nowrap' | 'pre' | 'pre-wrap' | 'pre-line';
  wordBreak?: 'normal' | 'break-all' | 'keep-all' | 'break-word';
  overflowWrap?: 'normal' | 'break-word' | 'anywhere';
  borderWidth?: string;
  borderStyle?: string;
  borderColor?: string;
  borderRadius?: string;
  boxShadow?: string;
  position?: string;
  left?: string;
  top?: string;
  right?: string;
  bottom?: string;
  zIndex?: number;
  transform?: string;
  overflow?: string;
  objectFit?: string;
}

export type ResponsiveStyles = Partial<Record<DeviceId, Partial<CanvasStyles>>>;

export interface DeviceVisibility {
  desktop: boolean;
  tablet: boolean;
  mobile: boolean;
}

export interface CanvasAnimation {
  hover?: string;
  entrance?: string;
  scroll?: string;
  duration?: number;
  easing?: string;
}

export interface FormField {
  id: string;
  type:
    | 'text'
    | 'textarea'
    | 'email'
    | 'phone'
    /** Same as 'phone'. Starter templates from the back end use it. */
    | 'tel'
    | 'number'
    | 'date'
    | 'url'
    | 'checkbox'
    | 'radio'
    | 'dropdown'
    | 'multiselect'
    | 'file'
    | 'consent';
  label: string;
  placeholder?: string;
  required?: boolean;
  options?: string[];
  conditional?: { fieldId: string; value: string };
}

export interface CanvasNodeBase {
  id: string;
  parentId: string | null;
  name: string;
  order: number;
  content: Record<string, unknown>;
  styles: CanvasStyles;
  responsiveStyles: ResponsiveStyles;
  properties: Record<string, unknown>;
  visibility: DeviceVisibility;
  locked?: boolean;
  animation?: CanvasAnimation;
}

export interface CanvasElement extends CanvasNodeBase {
  type: ElementType;
}

export interface CanvasContainer extends CanvasNodeBase {
  type: 'container';
  children: CanvasElement[];
}

export interface CanvasSection extends CanvasNodeBase {
  type: string;
  kind: SectionKind;
  visible: boolean;
  children: CanvasContainer[];
  components?: unknown[];
  variant?: string;
}

export interface DropTarget {
  parentId: string;
  parentKind: NodeKind;
  index: number;
  edge: 'before' | 'after' | 'inside';
  accepts: string[];
}

export interface NodeLocation {
  kind: NodeKind;
  node: CanvasSection | CanvasContainer | CanvasElement;
  section?: CanvasSection;
  container?: CanvasContainer;
  element?: CanvasElement;
  isFloating?: boolean;
}

export const DEVICE_WIDTHS: Record<DeviceId, number> = {
  desktop: 1280,
  tablet: 768,
  mobile: 390,
};

export const DEFAULT_VISIBILITY: DeviceVisibility = {
  desktop: true,
  tablet: true,
  mobile: true,
};

export const PREBUILT_SECTION_TYPES = new Set([
  'hero',
  'features',
  'services',
  'about',
  'cta',
  'pricing',
  'testimonials',
  'contact',
  'faq',
  'gallery',
  'blog',
  'logocloud',
  'stats',
  'team',
  'casestudies',
  'content',
  'layout',
  'text',
  'button',
  'html',
  'grid',
  'social',
]);

export const CANVAS_PARENT_RULES: Record<string, ReadonlySet<string>> = {
  page: new Set(['section']),
  section: new Set(['container']),
  container: new Set(['text', 'image', 'button', 'icon', 'video', 'divider', 'form', 'pdf', 'html', 'gallery', 'social']),
  element: new Set(),
};

export const FLOW_ELEMENT_TYPES = CANVAS_PARENT_RULES.container;
