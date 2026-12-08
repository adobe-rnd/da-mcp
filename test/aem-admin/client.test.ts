import {
  describe, it, expect, vi, beforeEach, afterEach,
} from 'vitest';
import { AemAdminClient } from '../../src/aem-admin/client';

describe('AemAdminClient', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let client: AemAdminClient;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    client = new AemAdminClient({ apiToken: 'test-token' });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('getSource performs a GET against the source endpoint with the bearer token', async () => {
    fetchMock.mockResolvedValue(new Response('<html></html>', {
      status: 200,
      headers: { 'content-type': 'text/html' },
    }));

    const result = await client.getSource('acme', 'site1', 'docs/page.html');

    expect(result).toBe('<html></html>');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.aem.live/acme/sites/site1/source/docs/page.html');
    expect(init.method ?? 'GET').toBe('GET');
    expect(init.headers.get('Authorization')).toBe('Bearer test-token');
  });

  it('listSources performs a GET with a trailing slash and maps the folder listing', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify([
      {
        name: 'page.html',
        size: 10,
        'content-type': 'text/html',
        'last-modified': '2021-01-01T00:00:00.000Z',
      },
    ]), { status: 200, headers: { 'content-type': 'application/json' } }));

    const result = await client.listSources('acme', 'site1', 'docs');

    expect(fetchMock.mock.calls[0][0]).toBe('https://api.aem.live/acme/sites/site1/source/docs/');
    expect(result).toEqual({
      sources: [
        {
          name: 'page',
          path: 'docs/page.html',
          type: 'file',
          lastModified: '2021-01-01T00:00:00.000Z',
          size: 10,
        },
      ],
      path: 'docs',
      org: 'acme',
      repo: 'site1',
    });
  });

  it('listSources on the root path requests a single trailing slash', async () => {
    fetchMock.mockResolvedValue(
      new Response('[]', {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    await client.listSources('acme', 'site1', '');

    expect(fetchMock.mock.calls[0][0]).toBe('https://api.aem.live/acme/sites/site1/source/');
  });

  it('createSource POSTs the raw content with the given content type', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 201, headers: {} }));

    const result = await client.createSource('acme', 'site1', 'docs/new.html', '<p>hi</p>', 'text/html');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.aem.live/acme/sites/site1/source/docs/new.html');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('<p>hi</p>');
    expect(init.headers.get('Content-Type')).toBe('text/html');
    expect(result).toEqual({
      success: true,
      path: 'docs/new.html',
      editUrl: 'https://da.live/edit#/acme/site1/docs/new',
      previewUrl: 'https://main--site1--acme.aem.page/docs/new',
      liveUrl: 'https://main--site1--acme.aem.live/docs/new',
    });
  });

  it('updateSource POSTs the raw content with If-Match: * so external images get interned', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 200, headers: {} }));

    const result = await client.updateSource('acme', 'site1', 'docs/page.html', '<p>updated</p>', 'text/html');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.aem.live/acme/sites/site1/source/docs/page.html');
    expect(init.method).toBe('POST');
    expect(init.headers.get('If-Match')).toBe('*');
    expect(init.headers.get('Content-Type')).toBe('text/html');
    expect(init.body).toBe('<p>updated</p>');
    expect(result).toEqual({
      success: true,
      path: 'docs/page.html',
      editUrl: 'https://da.live/edit#/acme/site1/docs/page',
      previewUrl: 'https://main--site1--acme.aem.page/docs/page',
      liveUrl: 'https://main--site1--acme.aem.live/docs/page',
    });
  });

  it('deleteSource issues a DELETE', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 200, headers: {} }));

    const result = await client.deleteSource('acme', 'site1', 'docs/page.html');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.aem.live/acme/sites/site1/source/docs/page.html');
    expect(init.method).toBe('DELETE');
    expect(result).toEqual({ success: true, path: 'docs/page.html' });
  });

  it('copyContent PUTs to the destination with a source query parameter', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      copied: [
        {
          src: '/docs/a.html',
          dst: '/docs/b.html',
        },
      ],
    }), { status: 200, headers: { 'content-type': 'application/json' } }));

    const result = await client.copyContent('acme', 'site1', 'docs/a.html', 'docs/b.html');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.aem.live/acme/sites/site1/source/docs/b.html?source=%2Fdocs%2Fa.html');
    expect(init.method).toBe('PUT');
    expect(result).toEqual({ success: true, path: '/docs/b.html' });
  });

  it('moveContent copies then deletes the source (2 calls)', async () => {
    fetchMock
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            copied: [
              {
                src: '/docs/a.html',
                dst: '/docs/b.html',
              },
            ],
          }),
          {
            status: 200,
            headers: { 'content-type': 'application/json' },
          },
        ),
      )
      .mockResolvedValueOnce(new Response('', { status: 200, headers: {} }));

    const result = await client.moveContent('acme', 'site1', 'docs/a.html', 'docs/b.html');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [copyUrl, copyInit] = fetchMock.mock.calls[0];
    expect(copyUrl).toBe('https://api.aem.live/acme/sites/site1/source/docs/b.html?source=%2Fdocs%2Fa.html');
    expect(copyInit.method).toBe('PUT');
    const [deleteUrl, deleteInit] = fetchMock.mock.calls[1];
    expect(deleteUrl).toBe('https://api.aem.live/acme/sites/site1/source/docs/a.html');
    expect(deleteInit.method).toBe('DELETE');
    expect(result).toEqual({ success: true, path: '/docs/b.html' });
  });

  it('getVersions GETs the .versions endpoint and maps entries', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify([
      {
        'version-date': '2021-01-01T00:00:00.000Z',
        'doc-path-hint': '/docs/a.html',
        'version-by': 'a@b.com',
      },
    ]), { status: 200, headers: { 'content-type': 'application/json' } }));

    const result = await client.getVersions('acme', 'site1', 'docs/a.html');

    expect(fetchMock.mock.calls[0][0]).toBe('https://api.aem.live/acme/sites/site1/source/docs/a.html/.versions');
    expect(result.versions).toHaveLength(1);
    expect(result.versions[0].path).toBe('/docs/a.html');
  });

  it('createVersion POSTs to the .versions endpoint with an optional comment query param', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 201, headers: {} }));

    const result = await client.createVersion('acme', 'site1', 'docs/a.html', 'Before redesign');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.aem.live/acme/sites/site1/source/docs/a.html/.versions?comment=Before%20redesign');
    expect(init.method).toBe('POST');
    expect(result).toEqual({ success: true, path: 'docs/a.html' });
  });

  it('createVersion omits the comment query param when no label is given', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 201, headers: {} }));

    await client.createVersion('acme', 'site1', 'docs/a.html');

    const [url] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.aem.live/acme/sites/site1/source/docs/a.html/.versions');
  });

  it('getVersion GETs the specific version by id', async () => {
    fetchMock.mockResolvedValue(new Response('<html>old</html>', {
      status: 200,
      headers: { 'content-type': 'text/html' },
    }));

    const result = await client.getVersion('acme', 'site1', 'docs/a.html', 'v1');

    expect(fetchMock.mock.calls[0][0]).toBe('https://api.aem.live/acme/sites/site1/source/docs/a.html/.versions/v1');
    expect(result).toBe('<html>old</html>');
  });

  it('getVersion URL-encodes the versionId', async () => {
    fetchMock.mockResolvedValue(new Response('<html>old</html>', {
      status: 200,
      headers: { 'content-type': 'text/html' },
    }));

    await client.getVersion('acme', 'site1', 'docs/a.html', 'v1/with a space?&');

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.aem.live/acme/sites/site1/source/docs/a.html/.versions/v1%2Fwith%20a%20space%3F%26',
    );
  });

  it('lookupMedia returns base64 data and mime type for binary content', async () => {
    fetchMock.mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      }),
    );

    const result = await client.lookupMedia('acme', 'site1', 'media/image.png');

    expect(fetchMock.mock.calls[0][0]).toBe('https://api.aem.live/acme/sites/site1/source/media/image.png');
    expect(result.mimeType).toBe('image/png');
    expect(typeof result.data).toBe('string');
  });

  it('uploadMedia POSTs decoded binary content and returns the uploaded media URI, width, and height', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      uri: 'https://main--site1--acme.aem.page/media_179215d07ba50c3de718fe84032ab683e64314853.jpg#width=711&height=417',
      meta: { type: 'image/jpeg', width: '711', height: '417' },
    }), { status: 200, headers: { 'content-type': 'application/json' } }));
    const base64Data = btoa('hello');

    const result = await client.uploadMedia(
      'acme',
      'site1',
      'media/file.txt',
      base64Data,
      'text/plain',
      'file.txt',
    );

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.aem.live/acme/sites/site1/media/');
    expect(init.method).toBe('POST');
    expect(init.headers.get('Content-Type')).toBe('text/plain');
    expect(result).toEqual({
      success: true,
      url: 'https://main--site1--acme.aem.page/media_179215d07ba50c3de718fe84032ab683e64314853.jpg#width=711&height=417',
      width: 711,
      height: 417,
    });
  });

  it('lookupFragment falls back to a plain GET on the fragment path', async () => {
    fetchMock.mockResolvedValue(
      new Response('fragment content', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      }),
    );

    const result = await client.lookupFragment('acme', 'site1', 'fragments/footer.html');

    expect(fetchMock.mock.calls[0][0]).toBe('https://api.aem.live/acme/sites/site1/source/fragments/footer.html');
    expect(result.path).toBe('fragments/footer.html');
  });

  it('throws a DAAPIError-shaped error on a non-ok response', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: 'not found' }), {
        status: 404,
        statusText: 'Not Found',
        headers: { 'content-type': 'application/json' },
      }),
    );

    await expect(client.getSource('acme', 'site1', 'missing.html')).rejects.toMatchObject({
      status: 404,
      message: 'not found',
    });
  });

  it('surfaces the x-error response header on a non-ok response', async () => {
    fetchMock.mockResolvedValue(new Response('', {
      status: 400,
      statusText: 'Bad Request',
      headers: { 'x-error': 'invalid path: docs/new-page.html' },
    }));

    await expect(client.createSource('acme', 'site1', 'docs/new-page.html', '<p>hi</p>')).rejects.toMatchObject({
      status: 400,
      details: { xError: 'invalid path: docs/new-page.html' },
    });
  });

  it('previewContent POSTs to the preview endpoint with no ref segment and no content-source header, using the response body\'s own previewUrl and falling back to the computed liveUrl (absent from a preview response)', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      preview: { status: 200, url: 'https://custom-branch--site1--acme.aem.page/docs/page' },
    }), { status: 200, headers: { 'content-type': 'application/json' } }));

    const result = await client.previewContent('acme', 'site1', 'docs/page.html');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.aem.live/acme/sites/site1/preview/docs/page.html');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('x-content-source-authorization')).toBeNull();
    expect(result).toEqual({
      success: true,
      path: 'docs/page.html',
      previewUrl: 'https://custom-branch--site1--acme.aem.page/docs/page',
      liveUrl: 'https://main--site1--acme.aem.live/docs/page',
    });
  });

  it('unpreviewContent issues a DELETE to the preview endpoint', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204, headers: {} }));

    const result = await client.unpreviewContent('acme', 'site1', 'docs/page.html');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.aem.live/acme/sites/site1/preview/docs/page.html');
    expect(init.method).toBe('DELETE');
    expect(result).toEqual({ success: true, path: 'docs/page.html' });
  });

  it('publishContent POSTs to the live endpoint with no ref segment, using the response body\'s own liveUrl and falling back to the computed previewUrl (absent from a live response)', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      live: { status: 200, url: 'https://custom-branch--site1--acme.aem.live/docs/page' },
    }), { status: 200, headers: { 'content-type': 'application/json' } }));

    const result = await client.publishContent('acme', 'site1', 'docs/page.html');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.aem.live/acme/sites/site1/live/docs/page.html');
    expect(init.method).toBe('POST');
    expect(result).toEqual({
      success: true,
      path: 'docs/page.html',
      previewUrl: 'https://main--site1--acme.aem.page/docs/page',
      liveUrl: 'https://custom-branch--site1--acme.aem.live/docs/page',
    });
  });

  it('unpublishContent issues a DELETE to the live endpoint', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204, headers: {} }));

    const result = await client.unpublishContent('acme', 'site1', 'docs/page.html');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.aem.live/acme/sites/site1/live/docs/page.html');
    expect(init.method).toBe('DELETE');
    expect(result).toEqual({ success: true, path: 'docs/page.html' });
  });
});

describe('AemAdminClient.getFlags', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let client: AemAdminClient;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    client = new AemAdminClient({ apiToken: 'test-token' });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('extracts flags rows from the plain-object config response', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      flags: [{ key: 'ew.enabled', value: 'true' }],
      prompts: [],
    }), { status: 200, headers: { 'content-type': 'application/json' } }));

    const flags = await client.getFlags('acme', 'site1');

    expect(fetchMock.mock.calls[0][0]).toBe('https://api.aem.live/acme/sites/site1/config/editor/da.json');
    expect(flags).toEqual({ 'ew.enabled': 'true' });
  });

  it('returns an empty map when there is no flags field', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ prompts: [] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }));

    const flags = await client.getFlags('acme', 'site1');

    expect(flags).toEqual({});
  });

  it('returns an empty map when the config does not exist (404)', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 404, headers: {} }));

    const flags = await client.getFlags('acme', 'site1');

    expect(flags).toEqual({});
  });

  it('does not log a noisy error block for the expected 404 (config-probe log noise)', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    fetchMock.mockResolvedValue(new Response('', { status: 404, headers: {} }));

    await client.getFlags('acme', 'site1');

    const errorLines = logSpy.mock.calls.filter((call) => (
      call[0] === 'AEM Admin API Error:' || call[0] === 'AEM Admin API Request Failed:'
    ));
    expect(errorLines).toHaveLength(0);
    logSpy.mockRestore();
  });
});

describe('AemAdminClient site config and status', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let client: AemAdminClient;
  const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    client = new AemAdminClient({ apiToken: 'test-token' });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads the whole site configuration', async () => {
    fetchMock.mockResolvedValue(json({ content: { source: { type: 'sourcebus' } } }));
    const result = await client.getSiteConfig('acme', 'site1');
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.aem.live/acme/sites/site1/config.json');
    expect(result).toEqual({ content: { source: { type: 'sourcebus' } } });
  });

  it('reads one sub-configuration such as the index definition', async () => {
    fetchMock.mockResolvedValue(new Response('version: 1\n', { status: 200, headers: { 'content-type': 'text/yaml' } }));
    const result = await client.getSiteConfig('acme', 'site1', 'content/query.yaml');
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.aem.live/acme/sites/site1/config/content/query.yaml');
    expect(result).toBe('version: 1\n');
  });

  it('switches the content store by posting the content sub-configuration', async () => {
    fetchMock.mockResolvedValue(json({ source: { type: 'sourcebus' } }));
    await client.updateSiteConfig('acme', 'site1', 'content.json', '{"source":{"type":"sourcebus"}}', 'application/json');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.aem.live/acme/sites/site1/config/content.json');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json');
    expect(init.body).toBe('{"source":{"type":"sourcebus"}}');
  });

  it('creates a missing sub-configuration with PUT', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 201 }));
    await client.updateSiteConfig('acme', 'site1', 'content/query.yaml', 'version: 1\n', 'text/yaml', 'PUT');
    expect(fetchMock.mock.calls[0][1].method).toBe('PUT');
  });

  it('reads the preview, live and index state of a page', async () => {
    fetchMock.mockResolvedValue(json({ preview: { status: 200 }, live: { status: 404 } }));
    const result = await client.getStatus('acme', 'site1', 'en/products/item-1');
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.aem.live/acme/sites/site1/status/en/products/item-1');
    expect(result).toEqual({ preview: { status: 200 }, live: { status: 404 } });
  });
});
