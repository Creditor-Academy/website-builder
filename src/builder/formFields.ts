import type { FormField } from './types';

/**
 * Field types the editor offers. Each one is drawn on the canvas and published as the same control.
 * The other FormField types (radio, dropdown, multiselect, file) still publish as a plain text box,
 * so they are not offered here.
 */
export const FORM_FIELD_TYPES: Array<{ value: FormField['type']; label: string }> = [
  { value: 'text', label: 'Text' },
  { value: 'textarea', label: 'Long text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'date', label: 'Date' },
  { value: 'url', label: 'URL' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'consent', label: 'Consent' },
];

/** Types for one field's menu. A field that already has a type we no longer offer keeps it. */
export function formFieldTypeOptions(current: FormField['type']) {
  if (current === 'tel') {
    return FORM_FIELD_TYPES.map((option) => (option.value === 'phone' ? { ...option, value: current } : option));
  }
  return !current || FORM_FIELD_TYPES.some((option) => option.value === current)
    ? FORM_FIELD_TYPES
    : [...FORM_FIELD_TYPES, { value: current, label: current }];
}

/** The old placeholder describes the old type ("you@example.com" on a date), so it does not carry over. */
export function changeFormFieldType(field: FormField, type: FormField['type']): FormField {
  if (type === field.type) return field;
  const { placeholder: _oldPlaceholder, ...rest } = field;
  return type === 'url' ? { ...rest, type, placeholder: 'https://example.com' } : { ...rest, type };
}

/** The <input> type for a one-line field. Must match INPUT_TYPES in the back end's static-site-generator.ts. */
export function formInputType(type: FormField['type']): 'text' | 'email' | 'tel' | 'number' | 'date' | 'url' {
  switch (type) {
    case 'phone':
    case 'tel':
      return 'tel';
    case 'email':
    case 'number':
    case 'date':
    case 'url':
      return type;
    default:
      return 'text';
  }
}
