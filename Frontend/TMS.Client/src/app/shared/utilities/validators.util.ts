import { AbstractControl, ValidationErrors } from '@angular/forms';

/**
 * Validator that rejects null, undefined, empty strings, and whitespace-only strings.
 * Returns `{ required: true }` so standard required-field `<mat-error>` blocks work uniformly.
 */
export function nonWhitespaceRequired(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  if (value === null || value === undefined) {
    return { required: true };
  }
  if (typeof value === 'string' && value.trim().length === 0) {
    return { required: true };
  }
  return null;
}
