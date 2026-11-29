import { describe, expect, it } from 'vitest';

import { countLabel } from './format';

describe('countLabel', () => {
  it('one, few and many in Romanian', () => {
    expect(countLabel(0, 'activitate', 'activități')).toBe('0 activități');
    expect(countLabel(1, 'activitate', 'activități')).toBe('1 activitate');
    expect(countLabel(2, 'activitate', 'activități')).toBe('2 activități');
    expect(countLabel(19, 'activitate', 'activități')).toBe('19 activități');
    expect(countLabel(20, 'activitate', 'activități')).toBe('20 de activități');
    expect(countLabel(101, 'activitate', 'activități')).toBe('101 activități');
    expect(countLabel(120, 'activitate', 'activități')).toBe('120 de activități');
  });
});
