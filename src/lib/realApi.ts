import supabase, { supabaseAnonKey, supabaseUrl } from './supabase';

export function installSupabaseApi() {
  if (!supabaseUrl || !supabaseAnonKey) return;
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const requestUrl = input instanceof Request ? input.url : String(input);
    const url = new URL(requestUrl, window.location.origin);
    if (url.origin !== window.location.origin || !url.pathname.startsWith('/api/')) return originalFetch(input, init);
    const { data: { session } } = await supabase.auth.getSession();
    const headers = new Headers(input instanceof Request ? input.headers : undefined);
    new Headers(init?.headers).forEach((value, key) => headers.set(key, value));
    headers.set('apikey', supabaseAnonKey);
    if (session?.access_token) headers.set('Authorization', `Bearer ${session.access_token}`);
    const target = new URL(`${supabaseUrl}/functions/v1/api`);
    target.searchParams.set('route', url.pathname.slice('/api/'.length));
    url.searchParams.forEach((value, key) => target.searchParams.append(key, value));
    const method = init?.method || (input instanceof Request ? input.method : 'GET');
    const requestInit: RequestInit = { ...init, method, headers };
    if (init?.body === undefined && input instanceof Request && method !== 'GET' && method !== 'HEAD') requestInit.body = await input.clone().arrayBuffer();
    return originalFetch(target, requestInit);
  };
}
