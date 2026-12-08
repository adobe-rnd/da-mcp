/**
 * MCP Server Setup
 * Initialize and configure the MCP server with all tools
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';
import { IAdminClient } from '../da-admin/types';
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
  handleUploadMedia,
  handleLookupFragment,
  handlePreviewContent,
  handleUnpreviewContent,
  handleGetStatus,
  handleGetSiteConfig,
  handleUpdateSiteConfig,
  handlePublishContent,
  handleUnpublishContent,
} from './handlers';

/**
 * Create and configure MCP server with all DA tools registered
 */
const INSTRUCTIONS = 'This server manages content on Experience Workspace / Document Authoring (DA) sites. '
  + 'Every tool requires org and repo (the site\'s organization and repository/site name). '
  + 'Use da_list_sources to browse folders and files, da_get_source to read a page or file\'s content, '
  + 'and da_create_source / da_update_source to create or edit pages. '
  + 'Paths are relative to the site root; a leading slash is optional and stripped automatically, '
  + 'and a path with no file extension is treated as an HTML page and given a .html extension automatically.';

export function createServer(client: IAdminClient, version: string): McpServer {
  const server = new McpServer({ name: 'da-live-admin', version }, { instructions: INSTRUCTIONS });

  server.registerTool('da_list_sources', {
    description: 'List all sources and directories in a site at a given path. Returns a list of files and folders with their metadata.',
    inputSchema: z.object({
      org: z.string().describe('Organization name (e.g., "adobe")'),
      repo: z.string().describe('Site / Repository name (e.g., "my-docs")'),
      path: z.string().optional().describe('Optional path within repository (e.g., "docs/guides"). Leave empty for root.'),
    }),
    annotations: { readOnlyHint: true },
  }, (args) => handleListSources(client, args) as Promise<CallToolResult>);

  server.registerTool('da_get_source', {
    description: 'Get the content of a specific source file from a site. Returns the file content and metadata.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().describe('Path to the file within the repository (e.g., "docs/index.md")'),
    }),
    annotations: { readOnlyHint: true },
  }, (args) => handleGetSource(client, args) as Promise<CallToolResult>);

  server.registerTool('da_create_source', {
    description: 'Create a new source file in a site with the specified content.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().describe('Path where the new file should be created (e.g., "docs/new-page.md")'),
      content: z.string().describe('Content of the new file'),
      contentType: z.string().optional().describe('Optional content type (e.g., "text/markdown", "text/html")'),
    }),
    annotations: { readOnlyHint: false, idempotentHint: false },
  }, (args) => handleCreateSource(client, args) as Promise<CallToolResult>);

  server.registerTool('da_update_source', {
    description: 'Update an existing source file in a site with new content.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().describe('Path to the file to update'),
      content: z.string().describe('New content for the file'),
      contentType: z.string().optional().describe('Optional content type'),
    }),
    annotations: { readOnlyHint: false, idempotentHint: true },
  }, (args) => handleUpdateSource(client, args) as Promise<CallToolResult>);

  server.registerTool('da_delete_source', {
    description: 'Delete a source file from a site. Use with caution as this operation cannot be undone.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().describe('Path to the file to delete'),
    }),
    annotations: { readOnlyHint: false, idempotentHint: true },
  }, (args) => handleDeleteSource(client, args) as Promise<CallToolResult>);

  server.registerTool('da_copy_content', {
    description: 'Copy content from one location to another within a site. Creates a duplicate of the source at the destination.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      sourcePath: z.string().describe('Path to the source file to copy from'),
      destinationPath: z.string().describe('Path where the file should be copied to'),
    }),
    annotations: { readOnlyHint: false, idempotentHint: false },
  }, (args) => handleCopyContent(client, args) as Promise<CallToolResult>);

  server.registerTool('da_move_content', {
    description: 'Move content from one location to another within a site. The source file will be removed.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      sourcePath: z.string().describe('Path to the source file to move from'),
      destinationPath: z.string().describe('Path where the file should be moved to'),
    }),
    annotations: { readOnlyHint: false, idempotentHint: false },
  }, (args) => handleMoveContent(client, args) as Promise<CallToolResult>);

  server.registerTool('da_get_versions', {
    description: 'Get version history for a source file in a site. Returns a list of versions with timestamps and metadata.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().describe('Path to the file'),
    }),
    annotations: { readOnlyHint: true },
  }, (args) => handleGetVersions(client, args) as Promise<CallToolResult>);

  server.registerTool('da_create_version', {
    description: 'Create a snapshot version of a source file in a site. '
      + 'Versions are also created automatically when a file is updated, so this is '
      + 'mainly useful to explicitly checkpoint a file before making risky changes.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().describe('Path to the file to version'),
      label: z.string().optional().describe('Optional label for this version (e.g., "Before Migration", "Backup")'),
    }),
    // destructiveHint: false is honest here (unlike da_create_source) - creating a version
    // snapshot never overwrites or removes the live document or any other version, on either
    // backend.
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
  }, (args) => handleCreateVersion(client, args) as Promise<CallToolResult>);

  server.registerTool('da_get_version', {
    description: 'Get the content of a specific version of a source file. '
      + 'The versionId must be the "url" value for that version from a prior '
      + 'da_get_versions call — it is an opaque identifier (its exact shape '
      + 'differs by backend) and should not be constructed manually.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().describe('Path to the file'),
      versionId: z.string().describe('The "url" value for the desired version, from a prior da_get_versions call'),
    }),
    annotations: { readOnlyHint: true },
  }, (args) => handleGetVersion(client, args) as Promise<CallToolResult>);

  server.registerTool('da_lookup_media', {
    description: 'Lookup media references in a site. Returns information about media assets including URLs and metadata.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      mediaPath: z.string().describe('Path to the media file'),
    }),
    annotations: { readOnlyHint: true },
  }, (args) => handleLookupMedia(client, args) as Promise<CallToolResult>);

  server.registerTool('da_lookup_fragment', {
    description: 'Lookup fragment references in a site. Returns information about content fragments.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      fragmentPath: z.string().describe('Path to the fragment'),
    }),
    annotations: { readOnlyHint: true },
  }, (args) => handleLookupFragment(client, args) as Promise<CallToolResult>);

  server.registerTool('da_upload_media', {
    description: 'Upload an image or media file to a DA repository. '
      + 'Provide exactly one content source: either "base64Data" (base64-encoded bytes) '
      + 'or "sourceUrl" (a public http/https URL the server fetches directly, e.g. a Firefly '
      + 'temporary asset URL with a short TTL). When using "sourceUrl", "mimeType" and "fileName" '
      + 'are auto-derived from the response and URL if not provided. '
      + 'Maximum file size is 4.5MB; larger files are rejected. '
      + 'Use the returned "url" to reference the uploaded image when present; otherwise use the returned "path". '
      + 'Do not assume the requested "path" is the uploaded image location: the server may return a generated URL instead. '
      + 'When choosing a requested path for images referenced in a page (e.g. during page creation or update), '
      + 'use a child folder named after the page, sibling to the page file '
      + '(e.g. page at "docs/my-page.html" → image at "docs/.my-page/image.png" with the folder name with a leading dot). '
      + 'For standalone uploads, request a path in the "media" folder '
      + '(e.g. "media/image.png").',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().describe(
        'The requested destination path. Use the returned "url" when present, otherwise the returned "path"; '
        + 'the server may return a generated URL instead of storing a file at this requested path. '
        + 'For page-related images use a dot-prefixed folder named after the page: "docs/.my-page/image.png". '
        + 'For standalone uploads use the media folder: "media/image.png".',
      ),
      base64Data: z.string().optional().describe('Base64-encoded file content. Provide this OR "sourceUrl", not both.'),
      sourceUrl: z.string().url().optional().describe(
        'Public http/https URL to fetch the media from (e.g. a Firefly temporary asset URL). '
        + 'Provide this OR "base64Data", not both.',
      ),
      mimeType: z.string().optional().describe(
        'MIME type of the file. Allowed: "image/svg+xml", "image/jpeg", "image/png", "image/avif", "image/webp". '
        + 'Optional when using "sourceUrl" — derived from the response Content-Type if omitted.',
      ),
      fileName: z.string().optional().describe(
        'Original filename including extension (e.g., "photo.jpg"). '
        + 'Optional when using "sourceUrl" — derived from the URL or destination path if omitted.',
      ),
    }),
    annotations: { readOnlyHint: false, idempotentHint: true },
  }, (args) => handleUploadMedia(client, args) as Promise<CallToolResult>);

  server.registerTool('da_get_status', {
    description: 'Get the preview, live and index state of a page (whether it is previewed or published, '
      + 'when, and by whom). Use it to verify a preview or publish, or before unpublishing.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().describe('Path to the page. The ".html" extension of a page is stripped automatically; sheets and files keep theirs (e.g. "data.json").'),
    }),
    annotations: { readOnlyHint: true },
  }, (args) => handleGetStatus(client, args) as Promise<CallToolResult>);

  server.registerTool('da_get_site_config', {
    description: 'Read the site configuration from the AEM configuration service: the whole site config, '
      + 'or one sub-configuration such as "content.json" (content source), "content/query.yaml" (query index '
      + 'definition) or "content/sitemap.yaml". Read it before updating it. '
      + 'Endpoints and formats: https://www.aem.live/docs/api.html',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().optional().describe('Sub-configuration path, e.g. "content.json" or "content/query.yaml". Omit for the whole site config.'),
    }),
    annotations: { readOnlyHint: true },
  }, (args) => handleGetSiteConfig(client, args) as Promise<CallToolResult>);

  server.registerTool('da_update_site_config', {
    description: 'Create or update one sub-configuration of the site in the AEM configuration service, '
      + 'e.g. "content.json" to change the content source or "content/query.yaml" to define the query index. '
      + 'POST updates an existing sub-configuration, PUT creates a missing one. Changes apply to the live site: '
      + 'read the current value first and confirm the change with the user. '
      + 'Endpoints and formats: https://www.aem.live/docs/api.html',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().describe('Sub-configuration path, e.g. "content.json" or "content/query.yaml"'),
      content: z.string().describe('The new value, as text (JSON or YAML)'),
      contentType: z.string().describe('Content type of the value, e.g. "application/json" or "text/yaml"'),
      method: z.enum(['POST', 'PUT']).optional().describe('POST (default) updates, PUT creates'),
    }),
    annotations: { readOnlyHint: false, destructiveHint: true },
  }, (args) => handleUpdateSiteConfig(client, args) as Promise<CallToolResult>);

  server.registerTool('da_preview_content', {
    description: 'Preview a document, publishing it to the AEM Edge Delivery preview environment. '
      + 'Simple (non-bulk) preview only.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().describe('Path to the page to preview. The ".html" extension of a page is stripped automatically (page URLs never include one); sheets and files keep theirs (e.g. "data.json").'),
    }),
    annotations: { readOnlyHint: false, idempotentHint: true },
  }, (args) => handlePreviewContent(client, args) as Promise<CallToolResult>);

  server.registerTool('da_unpreview_content', {
    description: 'Remove a document\'s preview from the AEM Edge Delivery preview environment.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().describe('Path to the page to unpreview. The ".html" extension of a page is stripped automatically (page URLs never include one); sheets and files keep theirs (e.g. "data.json").'),
    }),
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: true },
  }, (args) => handleUnpreviewContent(client, args) as Promise<CallToolResult>);

  server.registerTool('da_publish_content', {
    description: 'Publish a document to the AEM Edge Delivery live environment. '
      + 'Simple (non-bulk) publish only.',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().describe('Path to the page to publish. The ".html" extension of a page is stripped automatically (live URLs never include one); sheets and files keep theirs (e.g. "data.json").'),
    }),
    annotations: { readOnlyHint: false, idempotentHint: true },
  }, (args) => handlePublishContent(client, args) as Promise<CallToolResult>);

  server.registerTool('da_unpublish_content', {
    description: 'Remove a document from the AEM Edge Delivery live environment (unpublish).',
    inputSchema: z.object({
      org: z.string().describe('Organization name'),
      repo: z.string().describe('Site / Repository name'),
      path: z.string().describe('Path to the page to unpublish. The ".html" extension of a page is stripped automatically (live URLs never include one); sheets and files keep theirs (e.g. "data.json").'),
    }),
    annotations: { readOnlyHint: false, idempotentHint: true, destructiveHint: true },
  }, (args) => handleUnpublishContent(client, args) as Promise<CallToolResult>);

  return server;
}
