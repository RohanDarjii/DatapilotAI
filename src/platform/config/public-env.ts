export type PublicEnv = Readonly<{
  supabaseUrl: string;
  supabasePublishableKey: string;
}>;

type PublicEnvInput = {
  supabaseUrl?: string;
  supabasePublishableKey?: string;
};

export function parsePublicEnv(input: PublicEnvInput): PublicEnv {
  const rawUrl = input.supabaseUrl?.trim();
  const key = input.supabasePublishableKey?.trim();

  if (!rawUrl || !key) {
    throw new Error('Public Supabase configuration is incomplete.');
  }

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error('Public Supabase URL is invalid.');
  }

  const isLocalHttp =
    url.protocol === 'http:' &&
    ['localhost', '127.0.0.1'].includes(url.hostname);
  if (
    (url.protocol !== 'https:' && !isLocalHttp) ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      'Public Supabase URL must be an HTTPS origin or a local development origin.',
    );
  }

  return {
    supabaseUrl: url.origin,
    supabasePublishableKey: key,
  };
}

// Use only when the Supabase feature is initialized; the static scaffold needs no cloud credentials.
export function loadPublicEnv(): PublicEnv {
  return parsePublicEnv({
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabasePublishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}
