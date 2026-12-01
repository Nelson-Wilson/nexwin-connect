import { describe, expect, it } from 'vitest';
import { toSafeHttpUrl } from './safeUrl';

describe('toSafeHttpUrl', () => {
  it('keeps absolute http(s) URLs', () => {
    expect(toSafeHttpUrl('https://exemplo.com/promo')).toBe('https://exemplo.com/promo');
    expect(toSafeHttpUrl('http://exemplo.com')).toBe('http://exemplo.com/');
  });

  it('adds https:// when the scheme is missing', () => {
    expect(toSafeHttpUrl('exemplo.com/loja')).toBe('https://exemplo.com/loja');
  });

  it('rejects script-capable schemes', () => {
    expect(toSafeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(toSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
  });

  it('rejects empty or malformed values', () => {
    expect(toSafeHttpUrl('')).toBeNull();
    expect(toSafeHttpUrl('   ')).toBeNull();
    expect(toSafeHttpUrl(null)).toBeNull();
    expect(toSafeHttpUrl('https://')).toBeNull();
  });
});
