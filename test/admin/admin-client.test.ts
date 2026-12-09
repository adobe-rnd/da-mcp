import {
  describe, it, expect, vi, beforeEach,
} from 'vitest';

const isHlx6Mock = vi.hoisted(() => vi.fn());
vi.mock('../../src/admin/detect', () => ({ isHlx6: isHlx6Mock }));

const legacyMethods = {
  listSources: vi.fn().mockResolvedValue({
    sources: [], path: '', org: 'acme', repo: 'site1',
  }),
  getSource: vi.fn().mockResolvedValue('legacy-content'),
  createSource: vi.fn().mockResolvedValue({ success: true, path: 'legacy' }),
  updateSource: vi.fn().mockResolvedValue({ success: true, path: 'legacy' }),
  deleteSource: vi.fn().mockResolvedValue({ success: true, path: 'legacy' }),
  copyContent: vi.fn().mockResolvedValue({ success: true, path: 'legacy' }),
  moveContent: vi.fn().mockResolvedValue({ success: true, path: 'legacy' }),
  getVersions: vi.fn().mockResolvedValue({ versions: [] }),
  createVersion: vi.fn().mockResolvedValue({ success: true, path: 'legacy' }),
  getVersion: vi.fn().mockResolvedValue('legacy-version-content'),
  lookupMedia: vi.fn().mockResolvedValue({ data: '', mimeType: 'image/png' }),
  lookupFragment: vi.fn().mockResolvedValue({ path: 'legacy', url: '' }),
  uploadMedia: vi.fn().mockResolvedValue({ success: true, path: 'legacy' }),
  previewContent: vi.fn().mockResolvedValue({ success: true, path: 'legacy' }),
  unpreviewContent: vi.fn().mockResolvedValue({ success: true, path: 'legacy' }),
  publishContent: vi.fn().mockResolvedValue({ success: true, path: 'legacy' }),
  unpublishContent: vi.fn().mockResolvedValue({ success: true, path: 'legacy' }),
  getFlags: vi.fn().mockResolvedValue({}),
  getTranslateConfig: vi.fn(),
};

const aemMethods = {
  listSources: vi.fn().mockResolvedValue({
    sources: [], path: '', org: 'acme', repo: 'site1',
  }),
  getSource: vi.fn().mockResolvedValue('aem-content'),
  createSource: vi.fn().mockResolvedValue({ success: true, path: 'aem' }),
  updateSource: vi.fn().mockResolvedValue({ success: true, path: 'aem' }),
  deleteSource: vi.fn().mockResolvedValue({ success: true, path: 'aem' }),
  copyContent: vi.fn().mockResolvedValue({ success: true, path: 'aem' }),
  moveContent: vi.fn().mockResolvedValue({ success: true, path: 'aem' }),
  getVersions: vi.fn().mockResolvedValue({ versions: [] }),
  createVersion: vi.fn().mockResolvedValue({ success: true, path: 'aem' }),
  getVersion: vi.fn().mockResolvedValue('aem-version-content'),
  lookupMedia: vi.fn().mockResolvedValue({ data: '', mimeType: 'image/png' }),
  lookupFragment: vi.fn().mockResolvedValue({ path: 'aem', url: '' }),
  uploadMedia: vi.fn().mockResolvedValue({ success: true, path: 'aem' }),
  previewContent: vi.fn().mockResolvedValue({ success: true, path: 'aem' }),
  unpreviewContent: vi.fn().mockResolvedValue({ success: true, path: 'aem' }),
  publishContent: vi.fn().mockResolvedValue({ success: true, path: 'aem' }),
  unpublishContent: vi.fn().mockResolvedValue({ success: true, path: 'aem' }),
  getFlags: vi.fn().mockResolvedValue({}),
};

vi.mock('../../src/da-admin/client', () => ({
  DAAdminClient: vi.fn().mockImplementation(() => legacyMethods),
}));
vi.mock('../../src/aem-admin/client', () => ({
  AemAdminClient: vi.fn().mockImplementation(() => aemMethods),
}));

// Imported after the mocks so the mocked modules are in place.
// eslint-disable-next-line import/first
import { AdminClient } from '../../src/admin/admin-client';

describe('AdminClient', () => {
  let client: AdminClient;
  const kv = { get: vi.fn(), put: vi.fn() } as any;

  beforeEach(() => {
    vi.clearAllMocks();
    client = new AdminClient({
      apiToken: 'token', daadminService: {} as any, kv,
    });
  });

  const methodCalls: { method: keyof typeof legacyMethods; args: any[] }[] = [
    { method: 'listSources', args: ['acme', 'site1', 'docs'] },
    { method: 'getSource', args: ['acme', 'site1', 'docs/page.html'] },
    { method: 'createSource', args: ['acme', 'site1', 'docs/page.html', 'content', 'text/html'] },
    { method: 'updateSource', args: ['acme', 'site1', 'docs/page.html', 'content', 'text/html'] },
    { method: 'deleteSource', args: ['acme', 'site1', 'docs/page.html'] },
    { method: 'copyContent', args: ['acme', 'site1', 'docs/a.html', 'docs/b.html'] },
    { method: 'moveContent', args: ['acme', 'site1', 'docs/a.html', 'docs/b.html'] },
    { method: 'getVersions', args: ['acme', 'site1', 'docs/page.html'] },
    { method: 'createVersion', args: ['acme', 'site1', 'docs/page.html', 'Before redesign'] },
    { method: 'getVersion', args: ['acme', 'site1', 'docs/page.html', 'v1'] },
    { method: 'lookupMedia', args: ['acme', 'site1', 'media/image.png'] },
    { method: 'lookupFragment', args: ['acme', 'site1', 'fragments/footer.html'] },
    { method: 'uploadMedia', args: ['acme', 'site1', 'media/file.txt', 'base64', 'text/plain', 'file.txt'] },
    { method: 'previewContent', args: ['acme', 'site1', 'docs/page.html'] },
    { method: 'unpreviewContent', args: ['acme', 'site1', 'docs/page.html'] },
    { method: 'publishContent', args: ['acme', 'site1', 'docs/page.html'] },
    { method: 'unpublishContent', args: ['acme', 'site1', 'docs/page.html'] },
  ];

  describe.each(methodCalls)('$method', ({ method, args }) => {
    it('delegates to the legacy client when isHlx6 resolves false', async () => {
      isHlx6Mock.mockResolvedValue(false);

      await (client as any)[method](...args);

      expect((legacyMethods as any)[method]).toHaveBeenCalledWith(...args);
      expect((aemMethods as any)[method]).not.toHaveBeenCalled();
    });

    it('delegates to the AEM client when isHlx6 resolves true', async () => {
      isHlx6Mock.mockResolvedValue(true);

      await (client as any)[method](...args);

      expect((aemMethods as any)[method]).toHaveBeenCalledWith(...args);
      expect((legacyMethods as any)[method]).not.toHaveBeenCalled();
    });
  });

  it('checks isHlx6 with the org, repo, and kv passed to the constructor', async () => {
    isHlx6Mock.mockResolvedValue(false);

    await client.getSource('acme', 'site1', 'docs/page.html');

    expect(isHlx6Mock).toHaveBeenCalledWith('acme', 'site1', kv, {
      pingBaseUrl: undefined,
    });
  });

  it('passes a custom hlxAdminBaseUrl through to isHlx6', async () => {
    isHlx6Mock.mockResolvedValue(false);
    const customClient = new AdminClient({
      apiToken: 'token',
      daadminService: {} as any,
      kv,
      hlxAdminBaseUrl: 'https://custom.example.com',
    });

    await customClient.getSource('acme', 'site1', 'docs/page.html');

    expect(isHlx6Mock).toHaveBeenCalledWith('acme', 'site1', kv, {
      pingBaseUrl: 'https://custom.example.com',
    });
  });
});

describe('AdminClient editUrl resolution', () => {
  let client: AdminClient;
  const kv = { get: vi.fn(), put: vi.fn() } as any;

  beforeEach(() => {
    vi.clearAllMocks();
    legacyMethods.getFlags.mockResolvedValue({});
    aemMethods.getFlags.mockResolvedValue({});
    isHlx6Mock.mockResolvedValue(false);
    client = new AdminClient({
      apiToken: 'token', daadminService: {} as any, kv,
    });
  });

  it('always uses sheet# for a .json path, regardless of EW status', async () => {
    legacyMethods.getFlags.mockResolvedValue({ 'ew.enabled': 'true' });

    const result = await client.createSource('acme', 'site1', 'data/config.json', '{}', 'application/json');

    expect(result.editUrl).toBe('https://da.live/sheet#/acme/site1/data/config');
  });

  it('uses edit# when Experience Workspace is not enabled', async () => {
    const result = await client.createSource('acme', 'site1', 'docs/page.html', '<p>hi</p>');

    expect(result.editUrl).toBe('https://da.live/edit#/acme/site1/docs/page');
  });

  it('probes isHlx6 only once per createSource call, not once for routing and again for the EW check', async () => {
    await client.createSource('acme', 'site1', 'docs/page.html', '<p>hi</p>');

    expect(isHlx6Mock).toHaveBeenCalledTimes(1);
  });

  it('probes isHlx6 only once per updateSource call', async () => {
    await client.updateSource('acme', 'site1', 'docs/page.html', '<p>hi</p>');

    expect(isHlx6Mock).toHaveBeenCalledTimes(1);
  });

  it('reuses the single isHlx6 result for both routing and the EW site-flags fetch when HLX6', async () => {
    isHlx6Mock.mockResolvedValue(true);

    await client.createSource('acme', 'site1', 'docs/page.html', '<p>hi</p>');

    expect(isHlx6Mock).toHaveBeenCalledTimes(1);
    expect(aemMethods.getFlags).toHaveBeenCalledWith('acme', 'site1');
    expect(legacyMethods.getFlags).not.toHaveBeenCalledWith('acme', 'site1');
  });

  it('uses canvas# when the site-level ew.enabled flag is true', async () => {
    legacyMethods.getFlags.mockImplementation(async (org: string, repo?: string) => (
      repo ? { 'ew.enabled': 'true' } : {}
    ));

    const result = await client.updateSource('acme', 'site1', 'docs/page.html', '<p>hi</p>');

    expect(result.editUrl).toBe('https://da.live/canvas#/acme/site1/docs/page');
  });

  it('uses canvas# when only the org-level ew.enabled flag is true', async () => {
    legacyMethods.getFlags.mockImplementation(async (org: string, repo?: string) => (
      repo ? {} : { 'ew.enabled': 'true' }
    ));

    const result = await client.createSource('acme', 'site1', 'docs/page.html', '<p>hi</p>');

    expect(result.editUrl).toBe('https://da.live/canvas#/acme/site1/docs/page');
  });

  it('site-level flag overrides org-level flag', async () => {
    legacyMethods.getFlags.mockImplementation(async (org: string, repo?: string) => (
      repo ? { 'ew.enabled': 'false' } : { 'ew.enabled': 'true' }
    ));

    const result = await client.createSource('acme', 'site1', 'docs/page.html', '<p>hi</p>');

    expect(result.editUrl).toBe('https://da.live/edit#/acme/site1/docs/page');
  });

  it('fetches org-level flags via the legacy client even when the site is HLX6', async () => {
    isHlx6Mock.mockResolvedValue(true);
    aemMethods.getFlags.mockResolvedValue({ 'ew.enabled': 'true' });

    await client.createSource('acme', 'site1', 'docs/page.html', '<p>hi</p>');

    expect(legacyMethods.getFlags).toHaveBeenCalledWith('acme');
    expect(aemMethods.getFlags).toHaveBeenCalledWith('acme', 'site1');
  });

  it('uses canvas# when the HLX6 site-level flag is true', async () => {
    isHlx6Mock.mockResolvedValue(true);
    aemMethods.getFlags.mockImplementation(async (org: string, repo?: string) => (
      repo ? { 'ew.enabled': 'true' } : {}
    ));

    const result = await client.createSource('acme', 'site1', 'docs/page.html', '<p>hi</p>');

    expect(result.editUrl).toBe('https://da.live/canvas#/acme/site1/docs/page');
  });

  it('does not fail the whole call when resolving the authoring URL fails after a successful write', async () => {
    // isHlx6 itself is no longer a viable failure point here (it's resolved once, before the
    // write, in resolveClient - a failure there fails before any write happens). This defends
    // against any other unexpected failure inside resolveAuthoringUrl (e.g. a bug in getFlags).
    legacyMethods.getFlags.mockRejectedValueOnce(new Error('unexpected failure'));

    const result = await client.createSource('acme', 'site1', 'docs/page.html', '<p>hi</p>');

    expect(result).toEqual({ success: true, path: 'legacy' });
  });

  it('does the same for updateSource', async () => {
    legacyMethods.getFlags.mockRejectedValueOnce(new Error('unexpected failure'));

    const result = await client.updateSource('acme', 'site1', 'docs/page.html', '<p>hi</p>');

    expect(result).toEqual({ success: true, path: 'legacy' });
  });
});

describe('AdminClient translation methods', () => {
  let client: AdminClient;
  const kv = { get: vi.fn(), put: vi.fn() } as any;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    client = new AdminClient({
      apiToken: 'token', daadminService: {} as any, kv, imsProfileUrl: 'https://ims.test/profile',
    });
  });

  it('writes the project to .da/translation/active on the legacy backend without probing HLX6', async () => {
    const project = {
      org: 'acme', site: 'site1', title: 't', view: 'basics', urls: [{ suppliedPath: '/a' }], modifiedDate: 1,
    };

    await client.createTranslationProject('acme', 'site1', '123', project);

    expect(legacyMethods.createSource).toHaveBeenCalledWith(
      'acme',
      'site1',
      '.da/translation/active/123.json',
      JSON.stringify(project),
      'application/json',
      { createOnly: true },
    );
    expect(aemMethods.createSource).not.toHaveBeenCalled();
    expect(isHlx6Mock).not.toHaveBeenCalled();
  });

  it('lists translation project IDs from the legacy backend, newest first', async () => {
    legacyMethods.listSources.mockResolvedValueOnce([
      { path: '/acme/site1/.da/translation/active/100.json', lastModified: 5 },
      { path: '/acme/site1/.da/translation/active/notes', lastModified: 6 },
      { path: '/acme/site1/.da/translation/active/300.json', lastModified: 7 },
    ]);

    const result = await client.listTranslationProjects('acme', 'site1', false);

    expect(result).toEqual([{ id: '300', lastModified: 7 }, { id: '100', lastModified: 5 }]);
    expect(legacyMethods.listSources).toHaveBeenCalledWith('acme', 'site1', '.da/translation/active');
    expect(isHlx6Mock).not.toHaveBeenCalled();
  });

  it('returns no projects when the translation folder does not exist', async () => {
    legacyMethods.listSources.mockRejectedValueOnce({ status: 404, message: 'Not Found' });
    expect(await client.listTranslationProjects('acme', 'site1', true)).toEqual([]);
    expect(legacyMethods.listSources).toHaveBeenCalledWith('acme', 'site1', '.da/translation/archive');

    legacyMethods.listSources.mockRejectedValueOnce({ status: 403, message: 'Forbidden' });
    await expect(client.listTranslationProjects('acme', 'site1', false)).rejects.toMatchObject({ status: 403 });
  });

  it('reads a translation project from the legacy backend and parses text responses', async () => {
    legacyMethods.getSource.mockResolvedValueOnce({ title: 'json' });
    expect(await client.getTranslationProject('acme', 'site1', '123', false)).toEqual({ title: 'json' });
    expect(legacyMethods.getSource).toHaveBeenCalledWith('acme', 'site1', '.da/translation/active/123.json');

    legacyMethods.getSource.mockResolvedValueOnce('{"title":"text"}');
    expect(await client.getTranslationProject('acme', 'site1', '123', true)).toEqual({ title: 'text' });
    expect(legacyMethods.getSource).toHaveBeenLastCalledWith('acme', 'site1', '.da/translation/archive/123.json');
    expect(aemMethods.getSource).not.toHaveBeenCalled();
  });

  it('returns the site translate config when it exists', async () => {
    legacyMethods.getTranslateConfig.mockResolvedValueOnce({ config: { data: [] } });

    const result = await client.getTranslateConfig('acme', 'site1');

    expect(result).toEqual({ scope: 'site', sheets: { config: { data: [] } } });
    expect(legacyMethods.getTranslateConfig).toHaveBeenCalledTimes(1);
    expect(legacyMethods.getTranslateConfig).toHaveBeenCalledWith('acme', 'site1');
  });

  it('falls back to the org translate config, then null', async () => {
    const orgSheets = { languages: { data: [] } };
    legacyMethods.getTranslateConfig.mockResolvedValueOnce(null).mockResolvedValueOnce(orgSheets);
    expect(await client.getTranslateConfig('acme', 'site1')).toEqual({ scope: 'org', sheets: orgSheets });
    expect(legacyMethods.getTranslateConfig).toHaveBeenLastCalledWith('acme');

    legacyMethods.getTranslateConfig.mockResolvedValue(null);
    expect(await client.getTranslateConfig('acme', 'site1')).toBeNull();
  });

  it('reads the user email from the IMS profile with the caller token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ email: 'a@b.com' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    expect(await client.getUserEmail()).toBe('a@b.com');
    expect(fetchMock.mock.calls[0][0]).toBe('https://ims.test/profile');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer token');
  });

  it.each([
    ['a non-OK response', () => Promise.resolve(new Response('no', { status: 401 }))],
    ['a profile without an email', () => Promise.resolve(new Response('{}', { status: 200 }))],
    ['a network error', () => Promise.reject(new Error('offline'))],
  ])('returns undefined for %s', async (_label, impl) => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(impl));
    expect(await client.getUserEmail()).toBeUndefined();
  });
});
