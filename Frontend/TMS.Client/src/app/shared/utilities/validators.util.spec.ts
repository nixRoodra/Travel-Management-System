import { FormControl } from '@angular/forms';
import { nonWhitespaceRequired } from './validators.util';

describe('nonWhitespaceRequired', () => {
  it('returns { required: true } for empty strings', () => {
    expect(nonWhitespaceRequired(new FormControl(''))).toEqual({ required: true });
  });

  it('returns { required: true } for whitespace-only strings', () => {
    expect(nonWhitespaceRequired(new FormControl('   '))).toEqual({ required: true });
    expect(nonWhitespaceRequired(new FormControl('\t\n  '))).toEqual({ required: true });
  });

  it('returns { required: true } for null and undefined values', () => {
    expect(nonWhitespaceRequired(new FormControl(null))).toEqual({ required: true });
    expect(nonWhitespaceRequired(new FormControl(undefined))).toEqual({ required: true });
  });

  it('returns null for non-empty and trimmed-valid strings', () => {
    expect(nonWhitespaceRequired(new FormControl('London'))).toBeNull();
    expect(nonWhitespaceRequired(new FormControl('  London  '))).toBeNull();
  });

  it('returns null for non-string defined values such as 0, false, and Date', () => {
    expect(nonWhitespaceRequired(new FormControl(0))).toBeNull();
    expect(nonWhitespaceRequired(new FormControl(false))).toBeNull();
    expect(nonWhitespaceRequired(new FormControl(new Date(2026, 11, 1)))).toBeNull();
  });
});
