/**
 * MCP Tool Handlers
 * Business logic for each MCP tool
 */

import { DAAPIError, IAdminClient, ITranslationClient } from '../da-admin/types';
import { normalizePath, normalizePagePath, stripFileExtension } from '../utils/path';

/**
 * Format error for MCP client
 */
function formatError(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const daError = error as DAAPIError;
    const label = {
      'da-admin': 'DA Admin API Error',
      'aem-admin': 'AEM Admin API Error',
    }[daError.backend as string] || 'Admin API Error';
    return `${label} (${daError.status}): ${daError.message}${
      daError.details ? `\n${JSON.stringify(daError.details, null, 2)}` : ''
    }`;
  }

  if (error instanceof Error) {
    return `Error: ${error.message}`;
  }

  return `Unknown error: ${String(error)}`;
}

/**
 * Handler for da_list_sources tool
 */
export async function handleListSources(
  client: IAdminClient,
  args: { org: string; repo: string; path?: string },
) {
  try {
    const normalizedPath = normalizePath(args.path || '') || '';
    const response = await client.listSources(args.org, args.repo, normalizedPath);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_get_source tool
 */
export async function handleGetSource(
  client: IAdminClient,
  args: { org: string; repo: string; path: string },
) {
  try {
    const normalizedPath = normalizePagePath(args.path)!;
    const response = await client.getSource(args.org, args.repo, normalizedPath);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_create_source tool
 */
export async function handleCreateSource(
  client: IAdminClient,
  args: { org: string; repo: string; path: string; content: string; contentType?: string },
) {
  try {
    const normalizedPath = normalizePagePath(args.path)!;
    const response = await client.createSource(
      args.org,
      args.repo,
      normalizedPath,
      args.content,
      args.contentType,
    );
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_update_source tool
 */
export async function handleUpdateSource(
  client: IAdminClient,
  args: { org: string; repo: string; path: string; content: string; contentType?: string },
) {
  try {
    const normalizedPath = normalizePagePath(args.path)!;
    const response = await client.updateSource(
      args.org,
      args.repo,
      normalizedPath,
      args.content,
      args.contentType,
    );
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_delete_source tool
 */
export async function handleDeleteSource(
  client: IAdminClient,
  args: { org: string; repo: string; path: string },
) {
  try {
    const normalizedPath = normalizePagePath(args.path)!;
    const response = await client.deleteSource(args.org, args.repo, normalizedPath);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_copy_content tool
 */
export async function handleCopyContent(
  client: IAdminClient,
  args: { org: string; repo: string; sourcePath: string; destinationPath: string },
) {
  try {
    const normalizedSourcePath = normalizePagePath(args.sourcePath)!;
    const normalizedDestinationPath = normalizePagePath(args.destinationPath)!;
    const response = await client.copyContent(
      args.org,
      args.repo,
      normalizedSourcePath,
      normalizedDestinationPath,
    );
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_move_content tool
 */
export async function handleMoveContent(
  client: IAdminClient,
  args: { org: string; repo: string; sourcePath: string; destinationPath: string },
) {
  try {
    const normalizedSourcePath = normalizePagePath(args.sourcePath)!;
    const normalizedDestinationPath = normalizePagePath(args.destinationPath)!;
    const response = await client.moveContent(
      args.org,
      args.repo,
      normalizedSourcePath,
      normalizedDestinationPath,
    );
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_get_versions tool
 */
export async function handleGetVersions(
  client: IAdminClient,
  args: { org: string; repo: string; path: string },
) {
  try {
    const normalizedPath = normalizePagePath(args.path)!;
    const response = await client.getVersions(args.org, args.repo, normalizedPath);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_create_version tool
 */
export async function handleCreateVersion(
  client: IAdminClient,
  args: { org: string; repo: string; path: string; label?: string },
) {
  try {
    const normalizedPath = normalizePagePath(args.path)!;
    const response = await client.createVersion(args.org, args.repo, normalizedPath, args.label);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_get_version tool
 */
export async function handleGetVersion(
  client: IAdminClient,
  args: { org: string; repo: string; path: string; versionId: string },
) {
  try {
    const normalizedPath = normalizePagePath(args.path)!;
    const response = await client.getVersion(args.org, args.repo, normalizedPath, args.versionId);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_lookup_media tool
 */
export async function handleLookupMedia(
  client: IAdminClient,
  args: { org: string; repo: string; mediaPath: string },
) {
  try {
    const normalizedMediaPath = normalizePath(args.mediaPath)!;
    const response = await client.lookupMedia(args.org, args.repo, normalizedMediaPath);

    if (response.mimeType.startsWith('image/')) {
      return {
        content: [
          {
            type: 'image',
            data: response.data,
            mimeType: response.mimeType,
          },
        ],
      };
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_lookup_fragment tool
 */
export async function handleLookupFragment(
  client: IAdminClient,
  args: { org: string; repo: string; fragmentPath: string },
) {
  try {
    const normalizedFragmentPath = normalizePath(args.fragmentPath)!;
    const response = await client.lookupFragment(args.org, args.repo, normalizedFragmentPath);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

const UPLOAD_FETCH_TIMEOUT = 30000; // 30 seconds, mirrors DAAdminClient

const ALLOWED_MEDIA_MIME_TYPES = new Set([
  'image/svg+xml',
  'image/jpeg',
  'image/png',
  'image/avif',
  'image/webp',
]);

function assertAllowedMimeType(mimeType: string): void {
  if (!ALLOWED_MEDIA_MIME_TYPES.has(mimeType.toLowerCase())) {
    throw new Error(
      `Unsupported mimeType "${mimeType}". Allowed types: ${[...ALLOWED_MEDIA_MIME_TYPES].join(', ')}.`,
    );
  }
}

const MAX_MEDIA_SIZE_BYTES = 4.5 * 1024 * 1024; // 4.5MB

function assertWithinSizeLimit(byteSize: number): void {
  if (byteSize > MAX_MEDIA_SIZE_BYTES) {
    throw new Error(
      `File is too large (${byteSize} bytes). Maximum allowed size is ${MAX_MEDIA_SIZE_BYTES} bytes (4.5MB).`,
    );
  }
}

/**
 * Estimate the decoded byte size of a base64 string without fully decoding it.
 */
function estimateBase64ByteSize(base64: string): number {
  const { length } = base64;
  if (length === 0) return 0;
  let padding = 0;
  if (base64.endsWith('==')) padding = 2;
  else if (base64.endsWith('=')) padding = 1;
  return Math.floor((length * 3) / 4) - padding;
}

/**
 * Encode raw bytes to a base64 string.
 */
function bytesToBase64(bytes: Uint8Array): string {
  let binaryStr = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binaryStr += String.fromCharCode(bytes[i]);
  }
  return btoa(binaryStr);
}

/**
 * Derive a filename from an explicit override, a source URL, or the DA path.
 */
function deriveFileName(
  override: string | undefined,
  sourceUrl: string | undefined,
  daPath: string,
): string {
  if (override && override.trim()) return override.trim();

  if (sourceUrl) {
    try {
      const { pathname } = new URL(sourceUrl);
      const urlName = pathname.split('/').filter(Boolean).pop();
      if (urlName) return urlName;
    } catch {
      // fall through to DA path derivation
    }
  }

  const pathName = daPath.split('/').filter(Boolean).pop();
  return pathName || 'upload';
}

/**
 * Fetch binary content from a public URL, returning base64 data and MIME type.
 */
async function fetchMediaFromUrl(
  sourceUrl: string,
  mimeTypeOverride: string | undefined,
): Promise<{ base64Data: string; mimeType: string; byteSize: number }> {
  let parsed: URL;
  try {
    parsed = new URL(sourceUrl);
  } catch {
    throw new Error(`Invalid sourceUrl: ${sourceUrl}`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported URL scheme "${parsed.protocol}". Only http and https are allowed.`);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPLOAD_FETCH_TIMEOUT);

  try {
    const response = await fetch(sourceUrl, { signal: controller.signal });

    if (!response.ok) {
      throw new Error(`Failed to fetch sourceUrl (${response.status} ${response.statusText})`);
    }

    const contentLength = response.headers.get('content-length');
    if (contentLength) {
      assertWithinSizeLimit(Number(contentLength));
    }

    const contentType = response.headers.get('content-type');
    const mimeType = (mimeTypeOverride
      || (contentType ? contentType.split(';')[0].trim() : '')
      || 'application/octet-stream');

    const chunks: Uint8Array[] = [];
    let byteSize = 0;
    const reader = response.body?.getReader();
    if (reader) {
      try {
        for (;;) {
          // eslint-disable-next-line no-await-in-loop
          const { done, value } = await reader.read();
          if (done) break;
          byteSize += value.byteLength;
          assertWithinSizeLimit(byteSize);
          chunks.push(value);
        }
      } catch (error) {
        await reader.cancel().catch(() => {});
        throw error;
      } finally {
        reader.releaseLock();
      }
    }
    const bytes = new Uint8Array(byteSize);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }

    return { base64Data: bytesToBase64(bytes), mimeType, byteSize };
  } catch (error) {
    controller.abort();
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Timed out fetching sourceUrl after ${UPLOAD_FETCH_TIMEOUT}ms`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Handler for da_upload_media tool
 * Uploads images and media files to DA repository from either base64 data
 * or a public URL (e.g. a Firefly temporary asset URL).
 */
export async function handleUploadMedia(
  client: IAdminClient,
  args: {
    org: string;
    repo: string;
    path: string;
    base64Data?: string;
    sourceUrl?: string;
    mimeType?: string;
    fileName?: string;
  },
) {
  try {
    const hasBase64 = typeof args.base64Data === 'string' && args.base64Data.length > 0;
    const hasSourceUrl = typeof args.sourceUrl === 'string' && args.sourceUrl.length > 0;

    if (hasBase64 === hasSourceUrl) {
      throw new Error(
        'Provide exactly one of "base64Data" or "sourceUrl".',
      );
    }

    let cleanBase64: string;
    let mimeType: string;
    let byteSize: number;

    if (args.mimeType) {
      assertAllowedMimeType(args.mimeType);
    }

    if (hasSourceUrl) {
      const fetched = await fetchMediaFromUrl(args.sourceUrl!, args.mimeType);
      cleanBase64 = fetched.base64Data;
      mimeType = fetched.mimeType;
      byteSize = fetched.byteSize;
    } else {
      // Remove data URL prefix if present (e.g., "data:image/png;base64,")
      cleanBase64 = args.base64Data!;
      if (cleanBase64.includes(',')) {
        [, cleanBase64] = cleanBase64.split(',');
      }
      mimeType = args.mimeType || 'application/octet-stream';
      byteSize = estimateBase64ByteSize(cleanBase64);
    }

    assertAllowedMimeType(mimeType);
    assertWithinSizeLimit(byteSize);

    const fileName = deriveFileName(args.fileName, args.sourceUrl, args.path);

    const response = await client.uploadMedia(
      args.org,
      args.repo,
      args.path,
      cleanBase64,
      mimeType,
      fileName,
    );

    // Return the generated media URL or legacy destination path for reference
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            message: `Media uploaded successfully to ${response.url || args.path}`,
            ...(response.url ? {} : { path: args.path }),
            fileName,
            mimeType,
            byteSize,
            ...(hasSourceUrl ? { sourceUrl: args.sourceUrl } : {}),
            ...response,
          }, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_preview_content tool
 */
export async function handlePreviewContent(
  client: IAdminClient,
  args: { org: string; repo: string; path: string },
) {
  try {
    const normalizedPath = stripFileExtension(normalizePath(args.path)!);
    const response = await client.previewContent(args.org, args.repo, normalizedPath);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_unpreview_content tool
 */
export async function handleUnpreviewContent(
  client: IAdminClient,
  args: { org: string; repo: string; path: string },
) {
  try {
    const normalizedPath = stripFileExtension(normalizePath(args.path)!);
    const response = await client.unpreviewContent(args.org, args.repo, normalizedPath);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_publish_content tool
 */
export async function handlePublishContent(
  client: IAdminClient,
  args: { org: string; repo: string; path: string },
) {
  try {
    const normalizedPath = stripFileExtension(normalizePath(args.path)!);
    const response = await client.publishContent(args.org, args.repo, normalizedPath);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

/**
 * Handler for da_unpublish_content tool
 */
export async function handleUnpublishContent(
  client: IAdminClient,
  args: { org: string; repo: string; path: string },
) {
  try {
    const normalizedPath = stripFileExtension(normalizePath(args.path)!);
    const response = await client.unpublishContent(args.org, args.repo, normalizedPath);
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(response, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

const LOC_APP_URL = 'https://da.live/apps/loc';
const PROJECT_CREATE_ATTEMPTS = 5;

function toSuppliedPath(path: string): string {
  let pathname = path.trim();
  if (/^https?:\/\//i.test(pathname)) pathname = new URL(pathname).pathname;
  return `/${pathname.replace(/^\/+/, '').replace(/\.html$/, '')}`;
}

function formatLanguages(sheets: Record<string, any> | undefined) {
  const rows: any[] = sheets?.languages?.data ?? [];
  return rows
    .filter((row) => row?.name && String(row.name).trim())
    .map((row) => ({
      name: row.name,
      code: row.code,
      location: row.location,
      actions: row.actions,
      locales: row.locales || undefined,
    }));
}

function getConfigValue(sheets: Record<string, any> | undefined, key: string) {
  const rows: any[] = sheets?.config?.data ?? [];
  return rows.find((row) => row?.key === key)?.value || undefined;
}

/**
 * Handler for da_create_translation_project tool.
 * Writes a draft project in the da-nx loc app format and returns a link to open it there.
 */
export async function handleCreateTranslationProject(
  client: ITranslationClient,
  args: { org: string; repo: string; title: string; paths: string[] },
) {
  try {
    const title = args.title.trim().replaceAll(/[^a-zA-Z0-9]/g, '-').toLowerCase();
    if (!title.replaceAll('-', '')) throw new Error('A project title with at least one letter or number is required.');

    const suppliedPaths = [...new Set(args.paths.filter((p) => p?.trim()).map(toSuppliedPath))];
    if (!suppliedPaths.length) throw new Error('At least one page path is required.');

    const [config, email] = await Promise.all([
      client.getTranslateConfig(args.org, args.repo),
      client.getUserEmail(),
    ]);

    let id = String(Date.now());
    const project = {
      org: args.org,
      site: args.repo,
      title,
      view: 'basics',
      urls: suppliedPaths.map((suppliedPath) => ({ suppliedPath })),
      modifiedDate: Number(id),
      ...(email ? { createdBy: email, modifiedBy: email } : {}),
    };

    for (let attempt = 0; attempt < PROJECT_CREATE_ATTEMPTS; attempt += 1) {
      try {
        // eslint-disable-next-line no-await-in-loop
        await client.createTranslationProject(args.org, args.repo, id, project);
        break;
      } catch (error) {
        if (typeof error !== 'object' || error === null || !('status' in error)
          || error.status !== 412 || attempt === PROJECT_CREATE_ATTEMPTS - 1) throw error;
        id = String(Math.max(Date.now(), Number(id) + 1));
      }
    }

    const projectPath = `/${args.org}/${args.repo}/.da/translation/active/${id}`;
    const notes = [
      'The project is a draft. Open locUrl to review the pages, pick languages, and send it for translation.',
    ];
    if (!config) {
      notes.push('No translate.json was found for this site or org, so the loc app will use its default Google Translate config.');
    }
    if (!email) {
      notes.push('Could not read the user\'s email, so createdBy is not set. Turn on "View all" in the loc dashboard to see this project.');
    }

    const result = {
      success: true,
      projectPath: `${projectPath}.json`,
      locUrl: `${LOC_APP_URL}#/basics${projectPath}`,
      title,
      urls: project.urls,
      createdBy: email,
      configScope: config?.scope ?? 'default',
      translationService: getConfigValue(config?.sheets, 'translation.service.name'),
      availableLanguages: config ? formatLanguages(config.sheets) : undefined,
      notes,
    };

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: formatError(error),
        },
      ],
      isError: true,
    };
  }
}

const PROJECT_FETCH_CONCURRENCY = 5;
const SECRET_CONFIG_KEY = /secret|token|password|credential|api[._-]?key/i;

function jsonResult(result: unknown) {
  return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
}

function errorResult(error: unknown) {
  return { content: [{ type: 'text', text: formatError(error) }], isError: true };
}

function toIsoDate(value: unknown): string | undefined {
  const time = Number(value);
  return Number.isFinite(time) && time > 0 ? new Date(time).toISOString() : undefined;
}

// Mirrors the da-nx loc dashboard's summary status (views/dashboard/project-cache.js).
function getActionStatus(langs: any[], action: 'translation' | 'rollout'): string {
  const counts: Record<string, number> = {};
  langs.forEach((lang) => {
    const status = lang?.[action]?.status || 'not started';
    counts[status] = (counts[status] || 0) + 1;
  });
  const total = langs.length;
  if (counts.complete === total) return 'complete';
  if (counts['not started'] === total) return 'not started';
  if ((counts.cancelled || 0) === total - (counts.waiting || 0)) return 'cancelled';
  return 'in progress';
}

function getProjectStatuses(langs: any[] = []) {
  const translateLangs = langs.filter((lang) => lang?.action === 'translate');
  const rolloutLangs = langs.filter((lang) => lang?.locales);
  return {
    translateStatus: translateLangs.length ? getActionStatus(translateLangs, 'translation') : null,
    rolloutStatus: rolloutLangs.length ? getActionStatus(rolloutLangs, 'rollout') : null,
  };
}

function getLocUrl(org: string, repo: string, id: string, archived: boolean, view?: string) {
  const folder = archived ? 'archive' : 'active';
  return `${LOC_APP_URL}#/${view || 'dashboard'}/${org}/${repo}/.da/translation/${folder}/${id}`;
}

function parseProjectId(input: string): { id: string; archived?: boolean } {
  const trimmed = input.trim();
  const match = trimmed.match(/(\d+)(?:\.json)?\/?$/);
  if (!match) throw new Error(`"${input}" is not a translation project ID. Use the numeric ID from da_list_translation_projects or the project's locUrl.`);
  if (/\/translation\/archive\//.test(trimmed)) return { id: match[1], archived: true };
  if (/\/translation\/active\//.test(trimmed)) return { id: match[1], archived: false };
  return { id: match[1] };
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      // eslint-disable-next-line no-await-in-loop
      results[index] = await fn(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

/**
 * Handler for da_list_translation_projects tool.
 * Lists loc app projects, newest first, with the same summary statuses as the loc dashboard.
 */
export async function handleListTranslationProjects(
  client: ITranslationClient,
  args: { org: string; repo: string; archived?: boolean; limit?: number; includeUrls?: boolean },
) {
  try {
    const archived = args.archived ?? false;
    const limit = args.limit ?? 20;
    const entries = await client.listTranslationProjects(args.org, args.repo, archived);
    const page = entries.slice(0, limit);

    const projects = await mapWithConcurrency(page, PROJECT_FETCH_CONCURRENCY, async (entry) => {
      const base = {
        id: entry.id,
        createdOn: toIsoDate(entry.id),
        lastModified: toIsoDate(entry.lastModified),
      };
      try {
        const project = await client.getTranslationProject(args.org, args.repo, entry.id, archived);
        const langs: any[] = Array.isArray(project?.langs) ? project.langs : [];
        const urls: any[] = Array.isArray(project?.urls) ? project.urls : [];
        return {
          ...base,
          title: project?.title,
          createdBy: project?.createdBy,
          ...getProjectStatuses(langs),
          languages: langs.map((lang) => lang?.code || lang?.name).filter(Boolean),
          urlCount: urls.length,
          ...(args.includeUrls
            ? { urls: urls.map((url) => url?.suppliedPath).filter(Boolean) }
            : {}),
          locUrl: getLocUrl(args.org, args.repo, entry.id, archived, project?.view),
        };
      } catch (error) {
        return { ...base, error: formatError(error) };
      }
    });

    return jsonResult({
      archived,
      total: entries.length,
      returned: projects.length,
      projects,
    });
  } catch (error) {
    return errorResult(error);
  }
}

/**
 * Handler for da_get_translation_project tool.
 * Returns per-language translation and rollout progress for one loc app project.
 */
export async function handleGetTranslationProject(
  client: ITranslationClient,
  args: { org: string; repo: string; id: string; archived?: boolean },
) {
  try {
    const parsed = parseProjectId(args.id);
    const archived = parsed.archived ?? args.archived ?? false;
    const project = await client.getTranslationProject(args.org, args.repo, parsed.id, archived);
    const langs: any[] = Array.isArray(project?.langs) ? project.langs : [];
    const urls: any[] = Array.isArray(project?.urls) ? project.urls : [];

    return jsonResult({
      id: parsed.id,
      archived,
      title: project?.title,
      step: project?.view,
      createdBy: project?.createdBy,
      modifiedBy: project?.modifiedBy,
      createdOn: toIsoDate(parsed.id),
      ...getProjectStatuses(langs),
      urlCount: urls.length,
      urls: urls.map((url) => ({
        path: url?.suppliedPath,
        status: url?.status,
        error: url?.error,
      })),
      languages: langs.map((lang) => ({
        name: lang?.name,
        code: lang?.code,
        action: lang?.action,
        translation: lang?.translation ? {
          status: lang.translation.status,
          translated: lang.translation.translated,
          error: lang.translation.error,
        } : undefined,
        rollout: lang?.rollout ? {
          status: lang.rollout.status,
          ready: lang.rollout.ready,
        } : undefined,
        locales: Array.isArray(lang?.locales)
          ? lang.locales.map((locale: any) => locale?.code ?? locale)
          : undefined,
      })),
      locUrl: getLocUrl(args.org, args.repo, parsed.id, archived, project?.view),
    });
  } catch (error) {
    return errorResult(error);
  }
}

/**
 * Handler for da_get_translate_config tool.
 * Returns the translate.json the loc app uses for a site, with secret-looking values redacted.
 */
export async function handleGetTranslateConfig(
  client: ITranslationClient,
  args: { org: string; repo: string },
) {
  try {
    const config = await client.getTranslateConfig(args.org, args.repo);
    if (!config) {
      return jsonResult({
        scope: 'default',
        notes: ['No translate.json was found for this site or org, so the loc app uses its default Google Translate config.'],
      });
    }

    const rows: any[] = config.sheets?.config?.data ?? [];
    const settings = Object.fromEntries(rows
      .filter((row) => row?.key)
      .map((row) => [row.key, SECRET_CONFIG_KEY.test(row.key) ? '[redacted]' : row.value]));

    return jsonResult({
      scope: config.scope,
      configPath: config.scope === 'site'
        ? `/${args.org}/${args.repo}/.da/translate.json`
        : `/${args.org}/.da/translate.json`,
      translationService: getConfigValue(config.sheets, 'translation.service.name'),
      languages: formatLanguages(config.sheets),
      settings,
    });
  } catch (error) {
    return errorResult(error);
  }
}
