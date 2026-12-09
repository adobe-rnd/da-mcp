import { describe, it, expect } from 'vitest';
import { createServer } from '../../src/mcp/server';
import { IAdminClient, ITranslationClient } from '../../src/da-admin/types';

describe('createServer preview/publish tool registration', () => {
  const client = {} as unknown as IAdminClient & ITranslationClient;
  const server = createServer(client, '1.0.0');
  // _registeredTools is private on McpServer; there's no public API to list
  // registered tools without a connected transport, so we reach in directly
  // (same pragmatic `as any` pattern already used in admin-client.test.ts).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const registeredTools = (server as any)._registeredTools;

  it('documents returned upload references without requiring backend knowledge', () => {
    const tool = registeredTools.da_upload_media;
    expect(tool.description).not.toMatch(/HLX6|legacy/i);
    expect(tool.description).toContain('returned "url"');
    expect(tool.description).toContain('returned "path"');
    expect(tool.description).toContain('Do not assume');
    expect(tool.inputSchema.shape.path.description).not.toMatch(/HLX6|legacy/i);
    expect(tool.inputSchema.shape.path.description).toContain('requested');
    expect(tool.inputSchema.shape.path.description).toContain('returned');
  });

  it('registers all four preview/publish tools', () => {
    expect(Object.keys(registeredTools)).toEqual(expect.arrayContaining([
      'da_preview_content',
      'da_unpreview_content',
      'da_publish_content',
      'da_unpublish_content',
    ]));
  });

  it.each([
    'da_preview_content',
    'da_unpreview_content',
    'da_publish_content',
    'da_unpublish_content',
  ])('%s accepts org, repo, and path', (toolName) => {
    const tool = registeredTools[toolName];
    expect(Object.keys(tool.inputSchema.shape)).toEqual(['org', 'repo', 'path']);
  });

  it.each([
    'da_preview_content',
    'da_publish_content',
  ])('%s is not marked destructive', (toolName) => {
    expect(registeredTools[toolName].annotations.destructiveHint).not.toBe(true);
  });

  it.each([
    'da_unpreview_content',
    'da_unpublish_content',
  ])('%s is marked destructive and idempotent', (toolName) => {
    expect(registeredTools[toolName].annotations).toMatchObject({
      destructiveHint: true,
      idempotentHint: true,
    });
  });

  it('registers da_create_translation_project as a non-read-only tool', () => {
    const tool = registeredTools.da_create_translation_project;
    expect(tool).toBeDefined();
    expect(Object.keys(tool.inputSchema.shape)).toEqual(['org', 'repo', 'title', 'paths']);
    expect(tool.annotations).toEqual({ readOnlyHint: false, idempotentHint: false });
    expect(tool.description).toContain('locUrl');
    expect(tool.inputSchema.safeParse({
      org: 'acme', repo: 'site1', title: 't', paths: [],
    }).success).toBe(false);
  });

  it.each([
    ['da_list_translation_projects', ['org', 'repo', 'archived', 'limit', 'includeUrls']],
    ['da_get_translation_project', ['org', 'repo', 'id', 'archived']],
    ['da_get_translate_config', ['org', 'repo']],
  ])('registers %s as a read-only tool', (toolName, keys) => {
    const tool = registeredTools[toolName];
    expect(tool).toBeDefined();
    expect(Object.keys(tool.inputSchema.shape)).toEqual(keys);
    expect(tool.annotations).toEqual({ readOnlyHint: true });
  });
});
