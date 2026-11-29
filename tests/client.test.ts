import { describe, it, expect, vi, afterEach } from 'vitest';
import { XriftClient } from '../src/client.js';

describe('XriftClient', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('worlds, items プロパティを持つ', () => {
    const client = new XriftClient({ token: 'test-token' });

    expect(client.worlds).toBeDefined();
    expect(client.items).toBeDefined();
  });

  it('baseUrl をカスタマイズできる', () => {
    const client = new XriftClient({
      token: 'test-token',
      baseUrl: 'https://custom.api.com',
    });

    expect(client).toBeDefined();
  });

  it('worlds.upload sends renderer and includes it in contentHash', async () => {
    const requests: Array<{ url: string; body?: string }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        const body = typeof init?.body === 'string' ? init.body : undefined;
        requests.push({ url, body });
        if (url.endsWith('/upload-urls')) {
          return new Response(
            JSON.stringify({
              uploadUrls: [{ path: 'remoteEntry.js', uploadUrl: 'https://r2.test/put', publicUrl: 'https://r2.test/get', expiresAt: '' }],
              versionId: 'ver-1',
              contentHash: 'hash-12345678',
              versionNumber: 1,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ versionId: 'ver-1' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );

    const client = new XriftClient({ token: 'tok', baseUrl: 'https://api.test' });
    const fileData = new TextEncoder().encode('world-js');
    const files = [{ remotePath: 'remoteEntry.js', size: fileData.byteLength, contentType: 'application/javascript', data: fileData }];

    const resA = await client.worlds.upload(files, { worldId: 'w-1', name: 'W', renderer: 'webgpu' });
    const resB = await client.worlds.upload(files, { worldId: 'w-1', name: 'W' });

    const uploadUrlsBody = JSON.parse(requests[0].body ?? '{}');
    expect(uploadUrlsBody.renderer).toBe('webgpu');
    expect(resA.contentHash).not.toBe(resB.contentHash);
  });

  it('items.upload sends supportedRenderers and includes it in contentHash', async () => {
    const requests: Array<{ url: string; body?: string }> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        const body = typeof init?.body === 'string' ? init.body : undefined;
        requests.push({ url, body });
        if (url.endsWith('/upload-urls')) {
          return new Response(
            JSON.stringify({
              uploadUrls: [{ path: 'remoteEntry.js', uploadUrl: 'https://r2.test/put', publicUrl: 'https://r2.test/get', expiresAt: '' }],
              versionId: 'ver-1',
              contentHash: 'hash-12345678',
              versionNumber: 1,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ versionId: 'ver-1' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }),
    );

    const client = new XriftClient({ token: 'tok', baseUrl: 'https://api.test' });
    const fileData = new TextEncoder().encode('item-js');
    const files = [{ remotePath: 'remoteEntry.js', size: fileData.byteLength, contentType: 'application/javascript', data: fileData }];

    const resA = await client.items.upload(files, { itemId: 'i-1', name: 'I', supportedRenderers: ['webgpu'] });
    const resB = await client.items.upload(files, { itemId: 'i-1', name: 'I' });

    const uploadUrlsBody = JSON.parse(requests[0].body ?? '{}');
    expect(uploadUrlsBody.supportedRenderers).toEqual(['webgpu']);
    expect(resA.contentHash).not.toBe(resB.contentHash);
  });
});
