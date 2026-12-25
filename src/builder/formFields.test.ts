import { describe, expect, it } from 'vitest';
import { changeFormFieldType, formFieldTypeOptions, formInputType } from './formFields';

describe('form field types', () => {
  it('draws date, number and URL as their own input types', () => {
    expect(formInputType('date')).toBe('date');
    expect(formInputType('number')).toBe('number');
    expect(formInputType('url')).toBe('url');
    expect(formInputType('phone')).toBe('tel');
    expect(formInputType('text')).toBe('text');
  });

  it('drops a placeholder that described the old type', () => {
    const email = { id: 'f1', type: 'email', label: 'Email', placeholder: 'you@example.com', required: true } as const;
    expect(changeFormFieldType(email, 'date')).toEqual({ id: 'f1', type: 'date', label: 'Email', required: true });
    expect(changeFormFieldType(email, 'url').placeholder).toBe('https://example.com');
    expect(changeFormFieldType(email, 'email')).toBe(email);
  });

  it('keeps an older type in the menu only for a field that has it', () => {
    expect(formFieldTypeOptions('radio').map((option) => option.value)).toContain('radio');
    expect(formFieldTypeOptions('tel').filter((option) => option.label === 'Phone')).toEqual([{ value: 'tel', label: 'Phone' }]);
    expect(formFieldTypeOptions('text').map((option) => option.value)).not.toContain('radio');
  });
});
