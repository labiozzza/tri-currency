import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const template = readFileSync(new URL('../scripts/converter-service-worker.js', import.meta.url), 'utf8');
const scope = 'https://example.test/tri-currency/';
const files = ['./', './index.html', './assets/index-Abcd.js'];

function worker() {
  const handlers: Record<string, (event: any) => void> = {};
  const stores = new Map<string, { keys: () => Promise<{ url: string }[]>; match: ReturnType<typeof vi.fn>; addAll: ReturnType<typeof vi.fn> }>();
  const makeStore = (urls: string[] = []) => ({
    keys: async () => urls.map(url => ({ url })),
    match: vi.fn(async () => new Response('cached converter')),
    addAll: vi.fn(async () => {}),
  });
  const caches = {
    open: vi.fn(async (key: string) => {
      if (!stores.has(key)) stores.set(key, makeStore());
      return stores.get(key)!;
    }),
    keys: async () => [...stores.keys()],
    delete: vi.fn(async (key: string) => stores.delete(key)),
  };
  const fetch = vi.fn(async () => { throw new Error('offline'); });
  const self = {
    registration: { scope }, location: { origin: new URL(scope).origin },
    addEventListener: (name: string, handler: (event: any) => void) => { handlers[name] = handler; },
    skipWaiting: vi.fn(async () => {}), clients: { claim: vi.fn(async () => {}) },
  };
  runInNewContext(template.replace('__CACHE_VERSION__', 'test').replace('__PRECACHE__', JSON.stringify(files)),
    { self, caches, fetch, URL, Response });
  function request(url: string, mode = 'navigate') {
    let response: Promise<Response> | undefined;
    handlers.fetch({ request: { url, mode, method: 'GET' }, respondWith: (p: Promise<Response>) => { response = p; } });
    return response;
  }
  return { handlers, stores, makeStore, caches, fetch, self, request };
}

describe('converter service worker isolation', () => {
  it('only handles canonical converter navigations and exact precached assets', async () => {
    const w = worker();
    for (const path of ['2048', '2048/', '2048/index.html', 'bus-loop', 'bus-loop/', 'other/']) {
      expect(w.request(scope + path)).toBeUndefined();
      expect(w.request(scope + path + '?x=1', 'cors')).toBeUndefined();
    }
    expect(w.request('https://other.test/tri-currency/')).toBeUndefined();
    expect(w.request('https://example.test/elsewhere/assets/index-Abcd.js', 'cors')).toBeUndefined();
    for (const url of [scope, scope + '?x=1', scope + 'index.html?x=1']) {
      expect(await (await w.request(url))?.text()).toBe('cached converter');
    }
    expect(await (await w.request(scope + 'assets/index-Abcd.js', 'cors'))?.text()).toBe('cached converter');
    expect(w.request(scope + 'assets/not-known.js', 'cors')).toBeUndefined();
  });

  it('cleans only its scoped caches and identifiable legacy converter caches', async () => {
    const w = worker();
    const names = ['moneyflip-converter-v2:/tri-currency/:old', 'moneyflip-converter-v2:/other/:old',
      'tri-currency-123', 'tri-currency-456', 'bus-loop-pwa-v4', 'moneyflip-2048-/tri-currency/2048/-x'];
    for (const name of names) w.stores.set(name, w.makeStore(name === 'tri-currency-123' ?
      [scope + 'assets/index-Abcd.js'] : []));
    let done: Promise<void> | undefined;
    w.handlers.activate({ waitUntil: (p: Promise<void>) => { done = p; } });
    await done;
    expect([...w.stores.keys()]).toEqual(names.filter(n => ![names[0], names[2]].includes(n)));
    expect(w.self.clients.claim).toHaveBeenCalledOnce();
  });
});
