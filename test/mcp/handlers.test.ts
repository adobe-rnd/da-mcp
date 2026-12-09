import {
  describe, it, expect, vi, beforeEach, afterEach,
} from 'vitest';
import {
  handleListSources,
  handleGetSource,
  handleCreateSource,
  handleUpdateSource,
  handleDeleteSource,
  handleCopyContent,
  handleMoveContent,
  handleGetVersions,
  handleCreateVersion,
  handleGetVersion,
  handleLookupMedia,
  handleLookupFragment,
  handleUploadMedia,
  handlePreviewContent,
  handleUnpreviewContent,
  handlePublishContent,
  handleUnpublishContent,
  handleCreateTranslationProject,
  handleListTranslationProjects,
  handleGetTranslationProject,
  handleGetTranslateConfig,
} from '../../src/mcp/handlers';

// Mock the DA Admin Client
vi.mock('../../src/da-admin/client');

describe('formatError backend labeling', () => {
  let mockClient: any;

  beforeEach(() => {
    mockClient = { getSource: vi.fn() };
  });

  it('labels errors from the legacy DA Admin backend', async () => {
    mockClient.getSource.mockRejectedValue({
      status: 400, message: 'Bad Request', backend: 'da-admin',
    });

    const result = await handleGetSource(mockClient, { org: 'acme', repo: 'site1', path: 'docs/page.html' });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('DA Admin API Error (400): Bad Request');
    expect(result.content[0].text).not.toContain('AEM Admin API Error');
  });

  it('labels errors from the HLX6 AEM Admin backend', async () => {
    mockClient.getSource.mockRejectedValue({
      status: 400, message: 'Bad Request', backend: 'aem-admin',
    });

    const result = await handleGetSource(mockClient, { org: 'acme', repo: 'site1', path: 'docs/page.html' });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('AEM Admin API Error (400): Bad Request');
  });

  it('falls back to a generic Admin API Error label when backend is unspecified', async () => {
    mockClient.getSource.mockRejectedValue({ status: 500, message: 'Internal Server Error' });

    const result = await handleGetSource(mockClient, { org: 'acme', repo: 'site1', path: 'docs/page.html' });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('Admin API Error (500): Internal Server Error');
  });
});

describe('Handler path normalization', () => {
  let mockClient: any;

  beforeEach(() => {
    mockClient = {
      listSources: vi.fn().mockResolvedValue({ sources: [] }),
      getSource: vi.fn().mockResolvedValue({ content: '' }),
      createSource: vi.fn().mockResolvedValue({ success: true }),
      updateSource: vi.fn().mockResolvedValue({ success: true }),
      deleteSource: vi.fn().mockResolvedValue({ success: true }),
      copyContent: vi.fn().mockResolvedValue({ success: true }),
      moveContent: vi.fn().mockResolvedValue({ success: true }),
      getVersions: vi.fn().mockResolvedValue({ versions: [] }),
      createVersion: vi.fn().mockResolvedValue({ success: true }),
      getVersion: vi.fn().mockResolvedValue('version content'),
      lookupMedia: vi.fn().mockResolvedValue({ data: 'base64imagedata', mimeType: 'image/png' }),
      lookupFragment: vi.fn().mockResolvedValue({ url: '' }),
      uploadMedia: vi.fn().mockResolvedValue({ success: true }),
      previewContent: vi.fn().mockResolvedValue({ success: true }),
      unpreviewContent: vi.fn().mockResolvedValue({ success: true }),
      publishContent: vi.fn().mockResolvedValue({ success: true }),
      unpublishContent: vi.fn().mockResolvedValue({ success: true }),
    };
  });

  describe('handleListSources', () => {
    it('should normalize path with leading slash', async () => {
      await handleListSources(mockClient, { org: 'test', repo: 'repo', path: '/docs' });
      expect(mockClient.listSources).toHaveBeenCalledWith('test', 'repo', 'docs');
    });

    it('should normalize path with trailing slash', async () => {
      await handleListSources(mockClient, { org: 'test', repo: 'repo', path: 'docs/' });
      expect(mockClient.listSources).toHaveBeenCalledWith('test', 'repo', 'docs');
    });

    it('should normalize empty path', async () => {
      await handleListSources(mockClient, { org: 'test', repo: 'repo', path: '' });
      expect(mockClient.listSources).toHaveBeenCalledWith('test', 'repo', '');
    });

    it('should normalize single slash to empty string', async () => {
      await handleListSources(mockClient, { org: 'test', repo: 'repo', path: '/' });
      expect(mockClient.listSources).toHaveBeenCalledWith('test', 'repo', '');
    });

    it('should not modify valid path', async () => {
      await handleListSources(mockClient, { org: 'test', repo: 'repo', path: 'docs/file' });
      expect(mockClient.listSources).toHaveBeenCalledWith('test', 'repo', 'docs/file');
    });
  });

  describe('handleGetSource', () => {
    it('should normalize path with leading slash', async () => {
      await handleGetSource(mockClient, { org: 'test', repo: 'repo', path: '/docs/file.md' });
      expect(mockClient.getSource).toHaveBeenCalledWith('test', 'repo', 'docs/file.md');
    });

    it('should normalize path with both slashes', async () => {
      await handleGetSource(mockClient, { org: 'test', repo: 'repo', path: '/docs/file.md/' });
      expect(mockClient.getSource).toHaveBeenCalledWith('test', 'repo', 'docs/file.md');
    });

    it('should add .html extension when not provided', async () => {
      await handleGetSource(mockClient, { org: 'test', repo: 'repo', path: 'docs/page' });
      expect(mockClient.getSource).toHaveBeenCalledWith('test', 'repo', 'docs/page.html');
    });

    it('should preserve non-.html extensions', async () => {
      await handleGetSource(mockClient, { org: 'test', repo: 'repo', path: 'data/config.json' });
      expect(mockClient.getSource).toHaveBeenCalledWith('test', 'repo', 'data/config.json');
    });
  });

  describe('handleCreateSource', () => {
    it('should normalize path with leading slash', async () => {
      await handleCreateSource(mockClient, {
        org: 'test',
        repo: 'repo',
        path: '/docs/file.md',
        content: 'test',
      });
      expect(mockClient.createSource).toHaveBeenCalledWith('test', 'repo', 'docs/file.md', 'test', undefined);
    });

    it('should add .html extension when not provided', async () => {
      await handleCreateSource(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'docs/newpage',
        content: 'test',
      });
      expect(mockClient.createSource).toHaveBeenCalledWith('test', 'repo', 'docs/newpage.html', 'test', undefined);
    });
  });

  describe('handleUpdateSource', () => {
    it('should normalize path with leading slash', async () => {
      await handleUpdateSource(mockClient, {
        org: 'test',
        repo: 'repo',
        path: '/docs/file.md',
        content: 'test',
      });
      expect(mockClient.updateSource).toHaveBeenCalledWith('test', 'repo', 'docs/file.md', 'test', undefined);
    });

    it('should add .html extension when not provided', async () => {
      await handleUpdateSource(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'docs/page',
        content: 'updated',
      });
      expect(mockClient.updateSource).toHaveBeenCalledWith('test', 'repo', 'docs/page.html', 'updated', undefined);
    });
  });

  describe('handleDeleteSource', () => {
    it('should normalize path with leading slash', async () => {
      await handleDeleteSource(mockClient, { org: 'test', repo: 'repo', path: '/docs/file.md' });
      expect(mockClient.deleteSource).toHaveBeenCalledWith('test', 'repo', 'docs/file.md');
    });

    it('should add .html extension when not provided', async () => {
      await handleDeleteSource(mockClient, { org: 'test', repo: 'repo', path: 'docs/oldpage' });
      expect(mockClient.deleteSource).toHaveBeenCalledWith('test', 'repo', 'docs/oldpage.html');
    });
  });

  describe('handlePreviewContent', () => {
    it('should normalize path with leading slash', async () => {
      await handlePreviewContent(mockClient, { org: 'test', repo: 'repo', path: '/docs/page' });
      expect(mockClient.previewContent).toHaveBeenCalledWith('test', 'repo', 'docs/page');
    });

    it('should strip a .html extension, since preview URLs never include one', async () => {
      await handlePreviewContent(mockClient, { org: 'test', repo: 'repo', path: 'docs/page.html' });
      expect(mockClient.previewContent).toHaveBeenCalledWith('test', 'repo', 'docs/page');
    });
  });

  describe('handleUnpreviewContent', () => {
    it('should normalize path with leading slash', async () => {
      await handleUnpreviewContent(mockClient, { org: 'test', repo: 'repo', path: '/docs/page' });
      expect(mockClient.unpreviewContent).toHaveBeenCalledWith('test', 'repo', 'docs/page');
    });

    it('should strip a .html extension, since preview URLs never include one', async () => {
      await handleUnpreviewContent(mockClient, { org: 'test', repo: 'repo', path: 'docs/page.html' });
      expect(mockClient.unpreviewContent).toHaveBeenCalledWith('test', 'repo', 'docs/page');
    });
  });

  describe('handlePublishContent', () => {
    it('should normalize path with leading slash', async () => {
      await handlePublishContent(mockClient, { org: 'test', repo: 'repo', path: '/docs/page' });
      expect(mockClient.publishContent).toHaveBeenCalledWith('test', 'repo', 'docs/page');
    });

    it('should strip a .html extension, since live URLs never include one', async () => {
      await handlePublishContent(mockClient, { org: 'test', repo: 'repo', path: 'docs/page.html' });
      expect(mockClient.publishContent).toHaveBeenCalledWith('test', 'repo', 'docs/page');
    });
  });

  describe('handleUnpublishContent', () => {
    it('should normalize path with leading slash', async () => {
      await handleUnpublishContent(mockClient, { org: 'test', repo: 'repo', path: '/docs/page' });
      expect(mockClient.unpublishContent).toHaveBeenCalledWith('test', 'repo', 'docs/page');
    });

    it('should strip a .html extension, since live URLs never include one', async () => {
      await handleUnpublishContent(mockClient, { org: 'test', repo: 'repo', path: 'docs/page.html' });
      expect(mockClient.unpublishContent).toHaveBeenCalledWith('test', 'repo', 'docs/page');
    });
  });

  describe('handleCopyContent', () => {
    it('should normalize both source and destination paths with leading slashes', async () => {
      await handleCopyContent(mockClient, {
        org: 'test',
        repo: 'repo',
        sourcePath: '/old.md',
        destinationPath: '/new.md',
      });
      expect(mockClient.copyContent).toHaveBeenCalledWith('test', 'repo', 'old.md', 'new.md');
    });

    it('should normalize paths with trailing slashes', async () => {
      await handleCopyContent(mockClient, {
        org: 'test',
        repo: 'repo',
        sourcePath: 'old/',
        destinationPath: 'new/',
      });
      expect(mockClient.copyContent).toHaveBeenCalledWith('test', 'repo', 'old.html', 'new.html');
    });

    it('should normalize paths with both leading and trailing slashes', async () => {
      await handleCopyContent(mockClient, {
        org: 'test',
        repo: 'repo',
        sourcePath: '/docs/old/',
        destinationPath: '/docs/new/',
      });
      expect(mockClient.copyContent).toHaveBeenCalledWith('test', 'repo', 'docs/old.html', 'docs/new.html');
    });

    it('should add .html extension to paths without extensions', async () => {
      await handleCopyContent(mockClient, {
        org: 'test',
        repo: 'repo',
        sourcePath: 'source-page',
        destinationPath: 'dest-page',
      });
      expect(mockClient.copyContent).toHaveBeenCalledWith('test', 'repo', 'source-page.html', 'dest-page.html');
    });
  });

  describe('handleMoveContent', () => {
    it('should normalize both source and destination paths with leading slashes', async () => {
      await handleMoveContent(mockClient, {
        org: 'test',
        repo: 'repo',
        sourcePath: '/old.html',
        destinationPath: '/new.html',
      });
      expect(mockClient.moveContent).toHaveBeenCalledWith('test', 'repo', 'old.html', 'new.html');
    });

    it('should add .html extension to paths without extensions', async () => {
      await handleMoveContent(mockClient, {
        org: 'test',
        repo: 'repo',
        sourcePath: 'oldpage',
        destinationPath: 'newpage',
      });
      expect(mockClient.moveContent).toHaveBeenCalledWith('test', 'repo', 'oldpage.html', 'newpage.html');
    });
  });

  describe('handleGetVersions', () => {
    it('should normalize path with leading slash', async () => {
      await handleGetVersions(mockClient, { org: 'test', repo: 'repo', path: '/docs/file.md' });
      expect(mockClient.getVersions).toHaveBeenCalledWith('test', 'repo', 'docs/file.md');
    });

    it('should add .html extension when not provided', async () => {
      await handleGetVersions(mockClient, { org: 'test', repo: 'repo', path: 'docs/page' });
      expect(mockClient.getVersions).toHaveBeenCalledWith('test', 'repo', 'docs/page.html');
    });
  });

  describe('handleCreateVersion', () => {
    it('should normalize path with leading slash', async () => {
      await handleCreateVersion(mockClient, { org: 'test', repo: 'repo', path: '/docs/file.md' });
      expect(mockClient.createVersion).toHaveBeenCalledWith('test', 'repo', 'docs/file.md', undefined);
    });

    it('should add .html extension when not provided', async () => {
      await handleCreateVersion(mockClient, { org: 'test', repo: 'repo', path: 'docs/page' });
      expect(mockClient.createVersion).toHaveBeenCalledWith('test', 'repo', 'docs/page.html', undefined);
    });

    it('should pass through an optional label', async () => {
      await handleCreateVersion(mockClient, {
        org: 'test', repo: 'repo', path: 'docs/file.md', label: 'Before redesign',
      });
      expect(mockClient.createVersion).toHaveBeenCalledWith('test', 'repo', 'docs/file.md', 'Before redesign');
    });
  });

  describe('handleGetVersion', () => {
    it('should normalize path with leading slash but leave versionId untouched', async () => {
      await handleGetVersion(mockClient, {
        org: 'test', repo: 'repo', path: '/docs/file.md', versionId: '/versionsource/test/abc/def.html',
      });
      expect(mockClient.getVersion).toHaveBeenCalledWith(
        'test',
        'repo',
        'docs/file.md',
        '/versionsource/test/abc/def.html',
      );
    });

    it('should add .html extension to path when not provided', async () => {
      await handleGetVersion(mockClient, {
        org: 'test', repo: 'repo', path: 'docs/page', versionId: 'v1',
      });
      expect(mockClient.getVersion).toHaveBeenCalledWith('test', 'repo', 'docs/page.html', 'v1');
    });
  });

  describe('handleLookupMedia', () => {
    it('should normalize mediaPath with leading slash', async () => {
      await handleLookupMedia(mockClient, { org: 'test', repo: 'repo', mediaPath: '/media/image.png' });
      expect(mockClient.lookupMedia).toHaveBeenCalledWith('test', 'repo', 'media/image.png');
    });

    it('should return image content type for image responses', async () => {
      mockClient.lookupMedia.mockResolvedValue({ data: 'abc123', mimeType: 'image/jpeg' });
      const result = await handleLookupMedia(mockClient, { org: 'test', repo: 'repo', mediaPath: 'media/photo.jpg' });
      expect(result.content[0].type).toBe('image');
      expect(result.content[0].data).toBe('abc123');
      expect(result.content[0].mimeType).toBe('image/jpeg');
    });

    it('should return text content type for non-image responses', async () => {
      mockClient.lookupMedia.mockResolvedValue({ data: 'abc123', mimeType: 'application/pdf' });
      const result = await handleLookupMedia(mockClient, { org: 'test', repo: 'repo', mediaPath: 'docs/file.pdf' });
      expect(result.content[0].type).toBe('text');
    });
  });

  describe('handleLookupFragment', () => {
    it('should normalize fragmentPath with leading slash', async () => {
      await handleLookupFragment(mockClient, { org: 'test', repo: 'repo', fragmentPath: '/fragments/footer' });
      expect(mockClient.lookupFragment).toHaveBeenCalledWith('test', 'repo', 'fragments/footer');
    });
  });

  describe('handleUploadMedia', () => {
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    });

    it('should abort a stalled body after the fetch timeout and release the reader', async () => {
      vi.useFakeTimers();
      let streamController: ReadableStreamDefaultController<Uint8Array>;
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          streamController = controller;
          controller.enqueue(new Uint8Array([1]));
        },
      });
      let signal: AbortSignal;
      vi.stubGlobal('fetch', vi.fn().mockImplementation(async (_url, options) => {
        signal = options.signal;
        signal.addEventListener('abort', () => {
          streamController.error(new DOMException('aborted', 'AbortError'));
        });
        return new Response(body, { headers: { 'Content-Type': 'image/png' } });
      }));

      const pending = handleUploadMedia(mockClient, {
        org: 'test', repo: 'repo', path: 'media/image.png', sourceUrl: 'https://assets.example.com/image.png',
      });
      await vi.advanceTimersByTimeAsync(30000);
      const result = await pending;

      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain('Timed out fetching sourceUrl');
      expect(signal!.aborted).toBe(true);
      expect(body.locked).toBe(false);
      expect(vi.getTimerCount()).toBe(0);
      expect(mockClient.uploadMedia).not.toHaveBeenCalled();
    });

    it('should preserve a stream read error and release the reader', async () => {
      const body = new ReadableStream<Uint8Array>({
        pull(controller) { controller.error(new Error('stream failed')); },
      });
      const fetchMock = vi.fn().mockResolvedValue(new Response(body, {
        headers: { 'Content-Type': 'image/png' },
      }));
      vi.stubGlobal('fetch', fetchMock);

      const result = await handleUploadMedia(mockClient, {
        org: 'test', repo: 'repo', path: 'media/image.png', sourceUrl: 'https://assets.example.com/image.png',
      });

      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain('stream failed');
      expect(body.locked).toBe(false);
      expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
      expect(mockClient.uploadMedia).not.toHaveBeenCalled();
    });

    it('should abort an oversized declared response before reading its body', async () => {
      const pull = vi.fn();
      const body = new ReadableStream<Uint8Array>({ pull }, { highWaterMark: 0 });
      const fetchMock = vi.fn().mockResolvedValue(new Response(body, {
        headers: { 'Content-Length': '10000000', 'Content-Type': 'image/png' },
      }));
      vi.stubGlobal('fetch', fetchMock);

      const result = await handleUploadMedia(mockClient, {
        org: 'test', repo: 'repo', path: 'media/image.png', sourceUrl: 'https://assets.example.com/image.png',
      });

      expect(result.isError).toBe(true);
      expect(pull).not.toHaveBeenCalled();
      expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
      expect(mockClient.uploadMedia).not.toHaveBeenCalled();
    });

    it.each([undefined, '1'])('should stop and cancel an oversized stream with Content-Length %s', async (contentLength) => {
      let bytesRead = 0;
      const cancel = vi.fn();
      const body = new ReadableStream<Uint8Array>({
        pull(controller) {
          if (bytesRead === 8 * 1024 * 1024) {
            controller.close();
            return;
          }
          controller.enqueue(new Uint8Array(1024 * 1024));
          bytesRead += 1024 * 1024;
        },
        cancel,
      }, { highWaterMark: 0 });
      const headers = new Headers({ 'Content-Type': 'image/png' });
      if (contentLength) headers.set('Content-Length', contentLength);
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { headers })));

      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/big.png',
        sourceUrl: 'https://assets.example.com/big.png',
      });

      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain('File is too large');
      expect(bytesRead).toBe(5 * 1024 * 1024);
      expect(cancel).toHaveBeenCalledOnce();
      expect(body.locked).toBe(false);
      expect(mockClient.uploadMedia).not.toHaveBeenCalled();
    });

    it('should upload a multi-chunk stream at the exact size limit', async () => {
      const bytes = new Uint8Array(4.5 * 1024 * 1024).fill(42);
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(bytes.slice(0, 1024 * 1024));
          controller.enqueue(bytes.slice(1024 * 1024));
          controller.close();
        },
      });
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, {
        headers: { 'Content-Type': 'image/png' },
      })));

      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/image.png',
        sourceUrl: 'https://assets.example.com/image.png',
      });

      expect(result.isError).toBeUndefined();
      expect(JSON.parse(result.content[0].text).byteSize).toBe(bytes.length);
      const uploaded = mockClient.uploadMedia.mock.calls[0][3];
      expect(Buffer.from(uploaded, 'base64')).toEqual(Buffer.from(bytes));
      expect(body.locked).toBe(false);
    });

    it('should report the generated media URL without claiming a destination path', async () => {
      const url = 'https://main--repo--test.aem.page/media_123.png';
      mockClient.uploadMedia.mockResolvedValue({
        success: true, url, width: 100, height: 50,
      });

      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'docs/.page/image.png',
        base64Data: 'Zm9v',
        mimeType: 'image/png',
      });

      expect(JSON.parse(result.content[0].text)).toMatchObject({
        success: true,
        url,
        width: 100,
        height: 50,
        message: `Media uploaded successfully to ${url}`,
      });
      expect(JSON.parse(result.content[0].text)).not.toHaveProperty('path');
    });

    it('should retain the destination path for legacy DA uploads', async () => {
      mockClient.uploadMedia.mockResolvedValue({ success: true });

      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/image.png',
        base64Data: 'Zm9v',
        mimeType: 'image/png',
      });

      expect(JSON.parse(result.content[0].text)).toMatchObject({
        path: 'media/image.png',
        message: 'Media uploaded successfully to media/image.png',
      });
    });

    it('should strip data URL prefix before uploading', async () => {
      await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/image.png',
        base64Data: 'data:image/png;base64,Zm9v',
        mimeType: 'image/png',
        fileName: 'image.png',
      });

      expect(mockClient.uploadMedia).toHaveBeenCalledWith(
        'test',
        'repo',
        'media/image.png',
        'Zm9v',
        'image/png',
        'image.png',
      );
    });

    it('should fetch from sourceUrl and upload with derived mimeType and fileName', async () => {
      const bytes = new Uint8Array([102, 111, 111]); // "foo" → base64 "Zm9v"
      const fetchMock = vi.fn().mockResolvedValue(new Response(bytes, {
        headers: { 'Content-Type': 'image/jpeg; charset=utf-8' },
      }));
      vi.stubGlobal('fetch', fetchMock);

      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'docs/.my-page/hero.jpg',
        sourceUrl: 'https://firefly.example.com/assets/generated-image.jpg',
      });

      expect(fetchMock).toHaveBeenCalledWith(
        'https://firefly.example.com/assets/generated-image.jpg',
        expect.objectContaining({ signal: expect.anything() }),
      );
      expect(mockClient.uploadMedia).toHaveBeenCalledWith(
        'test',
        'repo',
        'docs/.my-page/hero.jpg',
        'Zm9v',
        'image/jpeg',
        'generated-image.jpg',
      );
      expect(result.isError).toBeUndefined();
    });

    it('should prefer explicit mimeType and fileName over derived values', async () => {
      const bytes = new Uint8Array([102, 111, 111]);
      const fetchMock = vi.fn().mockResolvedValue(new Response(bytes, {
        headers: { 'Content-Type': 'image/jpeg' },
      }));
      vi.stubGlobal('fetch', fetchMock);

      await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/x.bin',
        sourceUrl: 'https://firefly.example.com/assets/generated-image.jpg',
        mimeType: 'image/png',
        fileName: 'custom.png',
      });

      expect(mockClient.uploadMedia).toHaveBeenCalledWith(
        'test',
        'repo',
        'media/x.bin',
        'Zm9v',
        'image/png',
        'custom.png',
      );
    });

    it('should reject with application/octet-stream when no content-type is present and none is provided', async () => {
      const bytes = new Uint8Array([102, 111, 111]);
      const fetchMock = vi.fn().mockResolvedValue(new Response(bytes));
      vi.stubGlobal('fetch', fetchMock);

      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/asset',
        sourceUrl: 'https://firefly.example.com/download',
      });

      expect(result.isError).toBe(true);
      expect(mockClient.uploadMedia).not.toHaveBeenCalled();
    });

    it('should reject a disallowed mimeType', async () => {
      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/script.js',
        base64Data: 'Zm9v',
        mimeType: 'application/javascript',
      });

      expect(result.isError).toBe(true);
      expect(mockClient.uploadMedia).not.toHaveBeenCalled();
    });

    it.each([
      'image/svg+xml',
      'image/jpeg',
      'image/png',
      'image/avif',
      'image/webp',
    ])('should allow mimeType %s', async (mimeType) => {
      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/asset',
        base64Data: 'Zm9v',
        mimeType,
      });

      expect(result.isError).toBeUndefined();
      expect(mockClient.uploadMedia).toHaveBeenCalledWith(
        'test',
        'repo',
        'media/asset',
        'Zm9v',
        mimeType,
        'asset',
      );
    });

    it('should reject base64Data larger than the 4.5MB size limit', async () => {
      const oversizedBase64 = 'A'.repeat(7_000_000); // decodes to > 4.5MB

      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/big.png',
        base64Data: oversizedBase64,
        mimeType: 'image/png',
      });

      expect(result.isError).toBe(true);
      expect(mockClient.uploadMedia).not.toHaveBeenCalled();
    });

    it('should reject a sourceUrl response whose Content-Length exceeds the size limit', async () => {
      const fetchMock = vi.fn().mockResolvedValue(new Response(null, {
        headers: { 'Content-Length': '10000000' },
      }));
      vi.stubGlobal('fetch', fetchMock);

      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/big.png',
        sourceUrl: 'https://firefly.example.com/huge.png',
        mimeType: 'image/png',
      });

      expect(result.isError).toBe(true);
      expect(mockClient.uploadMedia).not.toHaveBeenCalled();
    });

    it('should reject a sourceUrl response body larger than the size limit even without Content-Length', async () => {
      const bytes = new Uint8Array(6 * 1024 * 1024); // 6MB, no Content-Length header
      const fetchMock = vi.fn().mockResolvedValue(new Response(bytes));
      vi.stubGlobal('fetch', fetchMock);

      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/big.png',
        sourceUrl: 'https://firefly.example.com/huge.png',
        mimeType: 'image/png',
      });

      expect(result.isError).toBe(true);
      expect(mockClient.uploadMedia).not.toHaveBeenCalled();
    });

    it('should error when both base64Data and sourceUrl are provided', async () => {
      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/image.png',
        base64Data: 'Zm9v',
        sourceUrl: 'https://firefly.example.com/image.png',
      });

      expect(result.isError).toBe(true);
      expect(mockClient.uploadMedia).not.toHaveBeenCalled();
    });

    it('should error when neither base64Data nor sourceUrl is provided', async () => {
      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/image.png',
      });

      expect(result.isError).toBe(true);
      expect(mockClient.uploadMedia).not.toHaveBeenCalled();
    });

    it('should error on non-http(s) URL schemes', async () => {
      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/image.png',
        sourceUrl: 'file:///etc/passwd',
      });

      expect(result.isError).toBe(true);
      expect(mockClient.uploadMedia).not.toHaveBeenCalled();
    });

    it('should error when the fetch response is not OK', async () => {
      const fetchMock = vi.fn().mockResolvedValue(new Response(null, {
        status: 404,
        statusText: 'Not Found',
      }));
      vi.stubGlobal('fetch', fetchMock);

      const result = await handleUploadMedia(mockClient, {
        org: 'test',
        repo: 'repo',
        path: 'media/image.png',
        sourceUrl: 'https://firefly.example.com/missing.png',
      });

      expect(result.isError).toBe(true);
      expect(mockClient.uploadMedia).not.toHaveBeenCalled();
    });
  });
});

describe('handleCreateTranslationProject', () => {
  let mockClient: any;
  const sheets = {
    config: { data: [{ key: 'translation.service.name', value: 'Google' }] },
    languages: {
      data: [
        {
          name: 'German', code: 'de', location: '/de', actions: 'Translate',
        },
        {
          name: '', code: '', location: '', actions: '',
        },
      ],
    },
  };

  beforeEach(() => {
    vi.spyOn(Date, 'now').mockReturnValue(1700000000000);
    mockClient = {
      getTranslateConfig: vi.fn().mockResolvedValue({ scope: 'site', sheets }),
      getUserEmail: vi.fn().mockResolvedValue('author@example.com'),
      createTranslationProject: vi.fn().mockResolvedValue({ success: true }),
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('writes a loc app project and returns a link to its basics step', async () => {
    const result = await handleCreateTranslationProject(mockClient, {
      org: 'acme',
      repo: 'site1',
      title: 'Spring Launch!',
      paths: ['en/products.html', '/en/products', 'https://main--site1--acme.aem.page/en/about', '/', ' '],
    });

    expect(result.isError).toBeUndefined();
    expect(mockClient.createTranslationProject).toHaveBeenCalledWith('acme', 'site1', '1700000000000', {
      org: 'acme',
      site: 'site1',
      title: 'spring-launch-',
      view: 'basics',
      urls: [{ suppliedPath: '/en/products' }, { suppliedPath: '/en/about' }, { suppliedPath: '/' }],
      modifiedDate: 1700000000000,
      createdBy: 'author@example.com',
      modifiedBy: 'author@example.com',
    });

    const body = JSON.parse(result.content[0].text);
    expect(body.locUrl).toBe('https://da.live/apps/loc#/basics/acme/site1/.da/translation/active/1700000000000');
    expect(body.projectPath).toBe('/acme/site1/.da/translation/active/1700000000000.json');
    expect(body.configScope).toBe('site');
    expect(body.translationService).toBe('Google');
    expect(body.availableLanguages).toEqual([
      {
        name: 'German', code: 'de', location: '/de', actions: 'Translate',
      },
    ]);
  });

  it('omits createdBy and explains the default config when lookups come back empty', async () => {
    mockClient.getUserEmail.mockResolvedValue(undefined);
    mockClient.getTranslateConfig.mockResolvedValue(null);

    const result = await handleCreateTranslationProject(mockClient, {
      org: 'acme', repo: 'site1', title: 'launch', paths: ['/en/a'],
    });

    const project = mockClient.createTranslationProject.mock.calls[0][3];
    expect(project).not.toHaveProperty('createdBy');
    expect(project).not.toHaveProperty('modifiedBy');
    const body = JSON.parse(result.content[0].text);
    expect(body.configScope).toBe('default');
    expect(body.availableLanguages).toBeUndefined();
    expect(body.notes.join(' ')).toMatch(/default Google Translate config/);
    expect(body.notes.join(' ')).toMatch(/View all/);
  });

  it('preserves directory and JSON paths while removing only HTML suffixes', async () => {
    const result = await handleCreateTranslationProject(mockClient, {
      org: 'acme',
      repo: 'site1',
      title: 'launch',
      paths: [
        ' /en/products/ ',
        'https://main--site1--acme.aem.page/en/about/?query=1#heading',
        '/en/placeholders.json',
        'https://main--site1--acme.aem.page/en/data.json',
        '/en/release.v2.html',
        '/en/release.v2',
        '///',
      ],
    });

    expect(result.isError).toBeUndefined();
    expect(JSON.parse(result.content[0].text).urls).toEqual([
      { suppliedPath: '/en/products/' },
      { suppliedPath: '/en/about/' },
      { suppliedPath: '/en/placeholders.json' },
      { suppliedPath: '/en/data.json' },
      { suppliedPath: '/en/release.v2' },
      { suppliedPath: '/' },
    ]);
  });

  it('retries timestamp collisions with new numeric IDs and returns the saved ID', async () => {
    mockClient.createTranslationProject
      .mockRejectedValueOnce({ status: 412, message: 'Precondition Failed', backend: 'da-admin' })
      .mockRejectedValueOnce({ status: 412, message: 'Precondition Failed', backend: 'da-admin' });

    const result = await handleCreateTranslationProject(mockClient, {
      org: 'acme', repo: 'site1', title: 'launch', paths: ['/en/a'],
    });

    expect(result.isError).toBeUndefined();
    const ids = mockClient.createTranslationProject.mock.calls.map((call: unknown[]) => call[2]);
    expect(ids).toEqual([
      '1700000000000', '1700000000001', '1700000000002',
    ]);
    const body = JSON.parse(result.content[0].text);
    expect(body.projectPath).toBe('/acme/site1/.da/translation/active/1700000000002.json');
    expect(body.locUrl).toBe('https://da.live/apps/loc#/basics/acme/site1/.da/translation/active/1700000000002');
  });

  it('reports the backend error after exhausting collision retries', async () => {
    mockClient.createTranslationProject.mockRejectedValue({
      status: 412, message: 'Precondition Failed', backend: 'da-admin',
    });

    const result = await handleCreateTranslationProject(mockClient, {
      org: 'acme', repo: 'site1', title: 'launch', paths: ['/en/a'],
    });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toBe('DA Admin API Error (412): Precondition Failed');
    expect(mockClient.createTranslationProject).toHaveBeenCalledTimes(5);
  });

  it.each([
    [{ title: '!!!', paths: ['/a'] }, /title/],
    [{ title: 'ok', paths: ['  '] }, /page path/],
  ])('rejects invalid input %#', async (input, message) => {
    const result = await handleCreateTranslationProject(mockClient, { org: 'acme', repo: 'site1', ...input });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toMatch(message);
    expect(mockClient.createTranslationProject).not.toHaveBeenCalled();
  });

  it('formats backend errors from the project write', async () => {
    mockClient.createTranslationProject.mockRejectedValue({ status: 403, message: 'Forbidden', backend: 'da-admin' });

    const result = await handleCreateTranslationProject(mockClient, {
      org: 'acme', repo: 'site1', title: 'launch', paths: ['/en/a'],
    });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toBe('DA Admin API Error (403): Forbidden');
    expect(mockClient.createTranslationProject).toHaveBeenCalledTimes(1);
  });
});

describe('translation status handlers', () => {
  let mockClient: any;
  const project = {
    title: 'spring-launch',
    view: 'dashboard',
    createdBy: 'author@example.com',
    modifiedBy: 'editor@example.com',
    urls: [{ suppliedPath: '/en/a', sourceContent: '<main></main>' }, { suppliedPath: '/en/b', status: 'error', error: 'Not found' }],
    langs: [
      {
        name: 'German',
        code: 'de',
        action: 'translate',
        translation: { status: 'complete', translated: 2, workflowTasks: ['x'] },
        rollout: { status: 'ready', ready: 2 },
        locales: [{ code: 'de-ch' }, { code: 'de-at' }],
      },
      {
        name: 'French', code: 'fr', action: 'translate', translation: { status: 'created', translated: 0 },
      },
      { name: 'Spanish', code: 'es', action: 'copy' },
    ],
  };

  beforeEach(() => {
    mockClient = {
      listTranslationProjects: vi.fn().mockResolvedValue([
        { id: '1700000000000', lastModified: 1700000001000 },
        { id: '1600000000000', lastModified: 1600000001000 },
        { id: '1500000000000' },
      ]),
      getTranslationProject: vi.fn().mockImplementation(async (_org, _repo, id) => {
        if (id === '1600000000000') throw Object.assign(new Error('Not Found'), { status: 404, backend: 'da-admin' });
        return project;
      }),
      getTranslateConfig: vi.fn(),
    };
  });

  it('lists projects with loc dashboard statuses and per-project errors', async () => {
    const result = await handleListTranslationProjects(mockClient, { org: 'acme', repo: 'site1', limit: 2 });

    expect(result.isError).toBeUndefined();
    expect(mockClient.listTranslationProjects).toHaveBeenCalledWith('acme', 'site1', false);
    expect(mockClient.getTranslationProject).toHaveBeenCalledTimes(2);
    const body = JSON.parse(result.content[0].text);
    expect(body).toMatchObject({ archived: false, total: 3, returned: 2 });
    expect(body.projects[0]).toEqual({
      id: '1700000000000',
      createdOn: '2023-11-14T22:13:20.000Z',
      lastModified: '2023-11-14T22:13:21.000Z',
      title: 'spring-launch',
      createdBy: 'author@example.com',
      translateStatus: 'in progress',
      rolloutStatus: 'in progress',
      languages: ['de', 'fr', 'es'],
      urlCount: 2,
      locUrl: 'https://da.live/apps/loc#/dashboard/acme/site1/.da/translation/active/1700000000000',
    });
    expect(body.projects[1]).toMatchObject({ id: '1600000000000', error: 'DA Admin API Error (404): Not Found' });
  });

  it('includes page paths when includeUrls is set', async () => {
    const result = await handleListTranslationProjects(mockClient, {
      org: 'acme', repo: 'site1', limit: 1, includeUrls: true,
    });
    const body = JSON.parse(result.content[0].text);
    expect(body.projects[0]).toMatchObject({ urlCount: 2, urls: ['/en/a', '/en/b'] });
    expect(result.content[0].text).not.toContain('sourceContent');
  });

  it('returns a list error when the folder cannot be read', async () => {
    mockClient.listTranslationProjects.mockRejectedValue({ status: 403, message: 'Forbidden', backend: 'da-admin' });
    const result = await handleListTranslationProjects(mockClient, { org: 'acme', repo: 'site1', archived: true });
    expect(result.isError).toBe(true);
    expect(mockClient.listTranslationProjects).toHaveBeenCalledWith('acme', 'site1', true);
  });

  it('returns per-language progress without loc app internals', async () => {
    const result = await handleGetTranslationProject(mockClient, { org: 'acme', repo: 'site1', id: '1700000000000' });

    expect(mockClient.getTranslationProject).toHaveBeenCalledWith('acme', 'site1', '1700000000000', false);
    const body = JSON.parse(result.content[0].text);
    expect(body).toMatchObject({
      id: '1700000000000',
      archived: false,
      step: 'dashboard',
      translateStatus: 'in progress',
      rolloutStatus: 'in progress',
      urlCount: 2,
      urls: [{ path: '/en/a' }, { path: '/en/b', status: 'error', error: 'Not found' }],
    });
    expect(body.languages[0]).toEqual({
      name: 'German',
      code: 'de',
      action: 'translate',
      translation: { status: 'complete', translated: 2 },
      rollout: { status: 'ready', ready: 2 },
      locales: ['de-ch', 'de-at'],
    });
    expect(body.languages[2]).toEqual({ name: 'Spanish', code: 'es', action: 'copy' });
    expect(result.content[0].text).not.toContain('sourceContent');
  });

  it.each([
    ['https://da.live/apps/loc#/dashboard/acme/site1/.da/translation/archive/1700000000000', true],
    ['/acme/site1/.da/translation/active/1700000000000.json', false],
  ])('reads the project ID and folder from %s', async (id, archived) => {
    await handleGetTranslationProject(mockClient, {
      org: 'acme', repo: 'site1', id, archived: !archived,
    });
    expect(mockClient.getTranslationProject).toHaveBeenCalledWith('acme', 'site1', '1700000000000', archived);
  });

  it('rejects an ID with no project number', async () => {
    const result = await handleGetTranslationProject(mockClient, { org: 'acme', repo: 'site1', id: 'spring-launch' });
    expect(result.isError).toBe(true);
    expect(mockClient.getTranslationProject).not.toHaveBeenCalled();
  });

  it('returns the translate config with secret-looking values redacted', async () => {
    mockClient.getTranslateConfig.mockResolvedValue({
      scope: 'org',
      sheets: {
        config: {
          data: [
            { key: 'translation.service.name', value: 'GLaaS' },
            { key: 'translation.service.prod.apiKey', value: 'abc' },
            { key: '', value: 'ignored' },
          ],
        },
        languages: { data: [{ name: 'German', code: 'de', actions: 'Translate' }] },
      },
    });

    const body = JSON.parse((await handleGetTranslateConfig(mockClient, { org: 'acme', repo: 'site1' })).content[0].text);

    expect(body).toEqual({
      scope: 'org',
      configPath: '/acme/.da/translate.json',
      translationService: 'GLaaS',
      languages: [{ name: 'German', code: 'de', actions: 'Translate' }],
      settings: { 'translation.service.name': 'GLaaS', 'translation.service.prod.apiKey': '[redacted]' },
    });
  });

  it('explains the default config when no translate.json exists', async () => {
    mockClient.getTranslateConfig.mockResolvedValue(null);
    const body = JSON.parse((await handleGetTranslateConfig(mockClient, { org: 'acme', repo: 'site1' })).content[0].text);
    expect(body.scope).toBe('default');
    expect(body.notes[0]).toContain('Google Translate');
  });
});
