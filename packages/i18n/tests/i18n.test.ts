import { describe, it, expect } from 'vitest';
import { getTranslation, translations } from '../src/index';

describe('@odiamart/i18n', () => {
  it('returns English translations by default', () => {
    const t = getTranslation('en');
    expect(t.brand.name).toBe('OdiaMart');
    expect(t.brand.delivery_badge).toContain('20–45 Mins');
    expect(t.nav.dashboard).toBe('Dashboard');
    expect(t.auth.sign_in).toBe('Sign In');
  });

  it('returns Odia translations for or locale', () => {
    const t = getTranslation('or');
    expect(t.brand.name).toBe('ଓଡ଼ିଆମାର୍ଟ');
    expect(t.nav.dashboard).toBe('ଡ୍ୟାସବୋର୍ଡ');
    expect(t.auth.sign_in).toContain('ପ୍ରବେଶ କରନ୍ତୁ');
  });

  it('has consistent keys across both language dictionaries', () => {
    const enKeys = Object.keys(translations.en).sort();
    const orKeys = Object.keys(translations.or).sort();
    expect(enKeys).toEqual(orKeys);

    for (const section of enKeys as Array<keyof typeof translations.en>) {
      const enSubKeys = Object.keys(translations.en[section]).sort();
      const orSubKeys = Object.keys(translations.or[section]).sort();
      expect(enSubKeys).toEqual(orSubKeys);
    }
  });
});
