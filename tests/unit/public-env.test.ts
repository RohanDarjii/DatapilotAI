import { describe, expect, it } from 'vitest';

import { parsePublicEnv } from '../../src/platform/config/public-env';

describe('public environment configuration', () => {
  it('rejects missing values without echoing them', () => {
    expect(() =>
      parsePublicEnv({ supabaseUrl: 'https://example.supabase.co' }),
    ).toThrow('Public Supabase configuration is incomplete.');
  });

  it('rejects an insecure remote origin', () => {
    expect(() =>
      parsePublicEnv({
        supabaseUrl: 'http://example.supabase.co',
        supabasePublishableKey: 'public-key',
      }),
    ).toThrow(
      'Public Supabase URL must be an HTTPS origin or a local development origin.',
    );
  });

  it('accepts a public HTTPS origin', () => {
    expect(
      parsePublicEnv({
        supabaseUrl: 'https://example.supabase.co/',
        supabasePublishableKey: 'public-key',
      }),
    ).toEqual({
      supabaseUrl: 'https://example.supabase.co',
      supabasePublishableKey: 'public-key',
    });
  });
});
