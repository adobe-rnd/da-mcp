import { describe, it, expect } from 'vitest';
import {
  normalizePath, normalizePagePath, buildEditUrl, buildAemUrls, buildDaUrl, toWebPath,
} from '../../src/utils/path';

describe('normalizePath', () => {
  describe('leading slash removal', () => {
    it('should remove leading slash from absolute path', () => {
      expect(normalizePath('/docs/file.md')).toBe('docs/file.md');
    });

    it('should remove leading slash from nested path', () => {
      expect(normalizePath('/path/to/nested/file.md')).toBe('path/to/nested/file.md');
    });

    it('should handle single leading slash', () => {
      expect(normalizePath('/file.md')).toBe('file.md');
    });

    it('should remove multiple leading slashes', () => {
      expect(normalizePath('///file.md')).toBe('file.md');
    });
  });

  describe('trailing slash removal', () => {
    it('should remove trailing slash from directory path', () => {
      expect(normalizePath('docs/file.md/')).toBe('docs/file.md');
    });

    it('should remove trailing slash from simple path', () => {
      expect(normalizePath('docs/')).toBe('docs');
    });

    it('should remove multiple trailing slashes', () => {
      expect(normalizePath('docs///')).toBe('docs');
    });
  });

  describe('both leading and trailing slash removal', () => {
    it('should remove both leading and trailing slashes', () => {
      expect(normalizePath('/docs/file.md/')).toBe('docs/file.md');
    });

    it('should handle directory with both slashes', () => {
      expect(normalizePath('/docs/')).toBe('docs');
    });

    it('should handle single slash', () => {
      expect(normalizePath('/')).toBe('');
    });

    it('should handle multiple slashes', () => {
      expect(normalizePath('///')).toBe('');
    });
  });

  describe('no modification needed', () => {
    it('should not modify path without slashes', () => {
      expect(normalizePath('docs/file.md')).toBe('docs/file.md');
    });

    it('should not modify simple filename', () => {
      expect(normalizePath('file.md')).toBe('file.md');
    });

    it('should preserve empty string', () => {
      expect(normalizePath('')).toBe('');
    });

    it('should trim whitespace', () => {
      expect(normalizePath('  docs/file.md  ')).toBe('docs/file.md');
    });

    it('should treat whitespace-only as empty', () => {
      expect(normalizePath('   ')).toBe('');
    });
  });

  describe('undefined handling', () => {
    it('should return undefined for undefined input', () => {
      expect(normalizePath(undefined)).toBe(undefined);
    });
  });

  describe('edge cases', () => {
    it('should handle multiple nested directories', () => {
      expect(normalizePath('/a/b/c/d/e/file.md')).toBe('a/b/c/d/e/file.md');
    });

    it('should handle paths with special characters', () => {
      expect(normalizePath('/docs/my-file_2024.md')).toBe('docs/my-file_2024.md');
    });

    it('should handle paths with dots', () => {
      expect(normalizePath('/.github/workflows/deploy.yml')).toBe('.github/workflows/deploy.yml');
    });
  });
});

describe('normalizePagePath', () => {
  describe('adding .html extension', () => {
    it('should add .html to path without extension', () => {
      expect(normalizePagePath('docs/file')).toBe('docs/file.html');
    });

    it('should add .html to simple filename without extension', () => {
      expect(normalizePagePath('file')).toBe('file.html');
    });

    it('should add .html to nested path without extension', () => {
      expect(normalizePagePath('docs/subfolder/page')).toBe('docs/subfolder/page.html');
    });
  });

  describe('preserving existing extensions', () => {
    it('should not modify path with .html extension', () => {
      expect(normalizePagePath('docs/file.html')).toBe('docs/file.html');
    });

    it('should not modify path with .md extension', () => {
      expect(normalizePagePath('docs/file.md')).toBe('docs/file.md');
    });

    it('should not modify path with .json extension', () => {
      expect(normalizePagePath('config/settings.json')).toBe('config/settings.json');
    });

    it('should not modify path with .xml extension', () => {
      expect(normalizePagePath('data/feed.xml')).toBe('data/feed.xml');
    });

    it('should not modify path with .txt extension', () => {
      expect(normalizePagePath('readme.txt')).toBe('readme.txt');
    });
  });

  describe('edge cases', () => {
    it('should handle empty string', () => {
      expect(normalizePagePath('')).toBe('');
    });

    it('should handle undefined', () => {
      expect(normalizePagePath(undefined)).toBe(undefined);
    });

    it('should handle filename with multiple dots', () => {
      expect(normalizePagePath('file.min.js')).toBe('file.min.js');
    });

    it('should handle directory with dots in name', () => {
      expect(normalizePagePath('v1.0/page')).toBe('v1.0/page.html');
    });

    it('should handle path with dots in directory names', () => {
      expect(normalizePagePath('.config/settings')).toBe('.config/settings.html');
    });

    it('should normalize and add extension in one step', () => {
      expect(normalizePagePath('  /docs/page  ')).toBe('docs/page.html');
    });
  });

  describe('buildEditUrl', () => {
    it('should strip the extension and build a da.live edit URL', () => {
      expect(buildEditUrl('acme', 'site1', 'docs/page.html')).toBe('https://da.live/edit#/acme/site1/docs/page');
    });

    it('should preserve a path with no extension as-is', () => {
      expect(buildEditUrl('acme', 'site1', 'docs/README')).toBe('https://da.live/edit#/acme/site1/docs/README');
    });

    it('should only strip the last extension for multi-dot filenames', () => {
      expect(buildEditUrl('acme', 'site1', 'assets/file.min.js')).toBe('https://da.live/edit#/acme/site1/assets/file.min');
    });

    it('should handle a root-level file', () => {
      expect(buildEditUrl('acme', 'site1', 'index.html')).toBe('https://da.live/edit#/acme/site1/index');
    });
  });

  describe('buildDaUrl', () => {
    it('should build an edit URL', () => {
      expect(buildDaUrl('acme', 'site1', 'docs/page.html', 'edit')).toBe('https://da.live/edit#/acme/site1/docs/page');
    });

    it('should build a sheet URL', () => {
      expect(buildDaUrl('acme', 'site1', 'data/config.json', 'sheet')).toBe('https://da.live/sheet#/acme/site1/data/config');
    });

    it('should build a canvas URL', () => {
      expect(buildDaUrl('acme', 'site1', 'docs/page.html', 'canvas')).toBe('https://da.live/canvas#/acme/site1/docs/page');
    });
  });

  describe('buildAemUrls', () => {
    it('should build the AEM preview and live URLs with the extension stripped', () => {
      expect(buildAemUrls('geometrixx', 'outdoors', 'test.html')).toEqual({
        previewUrl: 'https://main--outdoors--geometrixx.aem.page/test',
        liveUrl: 'https://main--outdoors--geometrixx.aem.live/test',
      });
    });

    it('should handle a nested path', () => {
      expect(buildAemUrls('acme', 'site1', 'docs/page.html')).toEqual({
        previewUrl: 'https://main--site1--acme.aem.page/docs/page',
        liveUrl: 'https://main--site1--acme.aem.live/docs/page',
      });
    });
  });
});

describe('toWebPath (preview/live/status resource path)', () => {
  it('drops the document extension of a page', () => {
    expect(toWebPath('docs/page.html')).toBe('docs/page');
    expect(toWebPath('docs/page.md')).toBe('docs/page');
  });

  it('keeps a page path without extension unchanged', () => {
    expect(toWebPath('en/rums/item-1')).toBe('en/rums/item-1');
  });

  it('keeps the extension of a sheet, which is previewed and served as .json', () => {
    expect(toWebPath('en/rums-data.json')).toBe('en/rums-data.json');
    expect(toWebPath('redirects.json')).toBe('redirects.json');
  });

  it('keeps the extension of media and other files', () => {
    expect(toWebPath('media/bottle.jpg')).toBe('media/bottle.jpg');
    expect(toWebPath('docs/guide.pdf')).toBe('docs/guide.pdf');
    expect(toWebPath('icons/logo.svg')).toBe('icons/logo.svg');
  });
});
