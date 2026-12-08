/**
 * AEM (HLX6) Admin API Client
 * Talks directly to api.aem.live for org/repos that have been migrated
 * to HLX6, per the `source` tag of the AEM Admin API OpenAPI spec.
 */

import {
  DAAPIError,
  IAdminClient,
  DAListSourcesResponse,
  DASourceContent,
  DAVersionsResponse,
  DAMediaContent,
  DAMediaReference,
  DAOperationResponse,
  SiteConfigWriteMethod,
} from '../da-admin/types';
import {
  AemAdminClientOptions,
  AemCopyResponse,
  AemFolderListingEntry,
  AemMediaUploadResponse,
  AemPreviewLiveResponse,
  AemVersionListingEntry,
} from './types';
import {
  mapCopyResponse, mapFolderListing, mapPreviewLiveResponse, mapVersionListing,
} from './mappers';
import { buildEditUrl, buildAemUrls } from '../utils/path';
import { rowsToMap } from '../utils/flags';

interface AemFlagsConfig {
  flags?: { key: string; value: string }[];
}

const DEFAULT_BASE_URL = 'https://api.aem.live';

export class AemAdminClient implements IAdminClient {
  private apiToken: string;

  private baseUrl: string;

  private timeout: number;

  constructor(options: AemAdminClientOptions) {
    this.apiToken = options.apiToken;
    this.baseUrl = options.baseUrl || DEFAULT_BASE_URL;
    this.timeout = options.timeout || 30000;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit & { binary?: boolean; quiet404?: boolean } = {},
  ): Promise<T> {
    const { binary, quiet404, ...requestOptions } = options;
    const headers = new Headers(requestOptions.headers || {});
    headers.set('Authorization', `Bearer ${this.apiToken}`);
    const method = requestOptions.method || 'GET';

    console.log(`AEM Admin API Call: Method: ${method} Endpoint: ${endpoint}`);
    if (requestOptions.body !== undefined) {
      const bodyLength = typeof requestOptions.body === 'string'
        ? requestOptions.body.length
        : (requestOptions.body as Uint8Array).byteLength;
      console.log(`  Content-Type: ${headers.get('Content-Type')}, Body length: ${bodyLength} bytes`);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    const startTime = Date.now();

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...requestOptions,
        headers,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const duration = Date.now() - startTime;
      console.log('AEM Admin API Response:', response.status, response.statusText, `(${duration}ms)`);

      if (!response.ok) {
        const error: DAAPIError = {
          status: response.status,
          message: response.statusText,
          backend: 'aem-admin',
        };
        const xError = response.headers.get('x-error');
        if (xError) {
          error.details = { ...error.details, xError };
        }
        try {
          const errorData: any = await response.json();
          error.details = { ...error.details, ...errorData };
          error.message = errorData.message || error.message;
        } catch {
          // response body was not JSON, keep statusText
        }
        if (!(quiet404 && response.status === 404)) {
          console.log('AEM Admin API Error:', JSON.stringify(error, null, 2));
        }
        throw error;
      }

      const contentType = response.headers.get('content-type');

      if (binary) {
        const mimeType = (contentType || 'application/octet-stream').split(';')[0].trim();
        const arrayBuffer = await response.arrayBuffer();
        const bytes = new Uint8Array(arrayBuffer);
        let binaryStr = '';
        for (let i = 0; i < bytes.length; i += 1) {
          binaryStr += String.fromCharCode(bytes[i]);
        }
        return { data: btoa(binaryStr), mimeType } as unknown as T;
      }

      const body = await response.text();
      if (!body) {
        return {} as unknown as T;
      }
      if (contentType?.includes('application/json')) {
        return JSON.parse(body) as T;
      }
      return body as unknown as T;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === 'AbortError') {
        console.log('AEM Admin API Timeout after', this.timeout, 'ms');
        const timeoutError = new Error('Request timeout') as Error & DAAPIError;
        timeoutError.status = 408;
        timeoutError.backend = 'aem-admin';
        throw timeoutError;
      }
      const isQuiet404 = quiet404 && typeof error === 'object' && error !== null
        && (error as DAAPIError).status === 404;
      if (!isQuiet404) {
        console.log('AEM Admin API Request Failed:', error);
      }
      throw error;
    }
  }

  async listSources(
    org: string,
    repo: string,
    path: string = '',
  ): Promise<DAListSourcesResponse> {
    const endpoint = path
      ? `/${org}/sites/${repo}/source/${path}/`
      : `/${org}/sites/${repo}/source/`;
    const raw = await this.request<AemFolderListingEntry[]>(endpoint);
    return mapFolderListing(raw, org, repo, path);
  }

  async getSource(org: string, repo: string, path: string): Promise<DASourceContent> {
    const endpoint = `/${org}/sites/${repo}/source/${path}`;
    return this.request<DASourceContent>(endpoint);
  }

  async createSource(
    org: string,
    repo: string,
    path: string,
    content: string,
    contentType: string = 'text/html',
  ): Promise<DAOperationResponse> {
    const endpoint = `/${org}/sites/${repo}/source/${path}`;
    await this.request<unknown>(endpoint, {
      method: 'POST',
      body: content,
      headers: { 'Content-Type': contentType },
    });
    return {
      success: true, path, editUrl: buildEditUrl(org, repo, path), ...buildAemUrls(org, repo, path),
    };
  }

  async updateSource(
    org: string,
    repo: string,
    path: string,
    content: string,
    contentType: string = 'text/html',
  ): Promise<DAOperationResponse> {
    const endpoint = `/${org}/sites/${repo}/source/${path}`;
    await this.request<unknown>(endpoint, {
      method: 'POST',
      body: content,
      headers: { 'Content-Type': contentType, 'If-Match': '*' },
    });
    return {
      success: true, path, editUrl: buildEditUrl(org, repo, path), ...buildAemUrls(org, repo, path),
    };
  }

  async deleteSource(org: string, repo: string, path: string): Promise<DAOperationResponse> {
    const endpoint = `/${org}/sites/${repo}/source/${path}`;
    await this.request<unknown>(endpoint, { method: 'DELETE' });
    return { success: true, path };
  }

  async copyContent(
    org: string,
    repo: string,
    sourcePath: string,
    destinationPath: string,
  ): Promise<DAOperationResponse> {
    const source = encodeURIComponent(`/${sourcePath}`);
    const endpoint = `/${org}/sites/${repo}/source/${destinationPath}?source=${source}`;
    const raw = await this.request<AemCopyResponse>(endpoint, { method: 'PUT' });
    return mapCopyResponse(raw, destinationPath);
  }

  async moveContent(
    org: string,
    repo: string,
    sourcePath: string,
    destinationPath: string,
  ): Promise<DAOperationResponse> {
    const copyResult = await this.copyContent(org, repo, sourcePath, destinationPath);
    await this.deleteSource(org, repo, sourcePath);
    return copyResult;
  }

  async getVersions(org: string, repo: string, path: string): Promise<DAVersionsResponse> {
    const endpoint = `/${org}/sites/${repo}/source/${path}/.versions`;
    const raw = await this.request<AemVersionListingEntry[]>(endpoint);
    return mapVersionListing(raw);
  }

  /**
   * Fetches the site config's 'flags' field as a plain key/value map (e.g.
   * used to check the 'ew.enabled' Experience Workspace flag). Not part
   * of IAdminClient — an internal capability, not an MCP tool. Unlike
   * DAAdminClient there is no org-only variant here — org-level Experience
   * Workspace checks always go through the legacy backend (see
   * AdminClient), matching da-nx's own convention since there's no site
   * to route by. Returns {} if the config or the flags field doesn't
   * exist (a common, expected case, not an error).
   */
  async getFlags(org: string, repo: string): Promise<Record<string, string>> {
    const endpoint = `/${org}/sites/${repo}/config/editor/da.json`;
    try {
      // quiet404: most orgs won't have a flags config sheet at all, so a 404 here is
      // expected/common, not worth logging a full error block for on every create/update.
      const raw = await this.request<AemFlagsConfig>(endpoint, { quiet404: true });
      return rowsToMap(raw.flags ?? []);
    } catch {
      return {};
    }
  }

  async createVersion(
    org: string,
    repo: string,
    path: string,
    label?: string,
  ): Promise<DAOperationResponse> {
    const comment = label ? `?comment=${encodeURIComponent(label)}` : '';
    const endpoint = `/${org}/sites/${repo}/source/${path}/.versions${comment}`;
    await this.request<unknown>(endpoint, { method: 'POST' });
    return { success: true, path };
  }

  async getVersion(
    org: string,
    repo: string,
    path: string,
    versionId: string,
  ): Promise<DASourceContent> {
    const endpoint = `/${org}/sites/${repo}/source/${path}/.versions/${encodeURIComponent(versionId)}`;
    return this.request<DASourceContent>(endpoint);
  }

  async lookupMedia(org: string, repo: string, mediaPath: string): Promise<DAMediaContent> {
    const endpoint = `/${org}/sites/${repo}/source/${mediaPath}`;
    return this.request<DAMediaContent>(endpoint, { binary: true });
  }

  async lookupFragment(
    org: string,
    repo: string,
    fragmentPath: string,
  ): Promise<DAMediaReference> {
    // No fragment/include-resolution endpoint exists on api.aem.live per the
    // OpenAPI spec. Best-effort: fetch the raw document at that path.
    // This does NOT resolve nested fragment includes like legacy DA's
    // /fragment endpoint does — flagged in the design doc as needing
    // product/API-team confirmation before being treated as feature-complete.
    const endpoint = `/${org}/sites/${repo}/source/${fragmentPath}`;
    await this.request<string>(endpoint);
    return { path: fragmentPath, url: `${this.baseUrl}${endpoint}` };
  }

  async uploadMedia(
    org: string,
    repo: string,
    _path: string,
    base64Data: string,
    mimeType: string,
    _fileName: string,
  ): Promise<DAOperationResponse> {
    const binaryString = atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i += 1) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const endpoint = `/${org}/sites/${repo}/media/`;
    const response = await this.request<AemMediaUploadResponse>(endpoint, {
      method: 'POST',
      body: bytes,
      headers: { 'Content-Type': mimeType },
    });

    return {
      success: true,
      url: response.uri,
      ...(response.meta?.width ? { width: Number(response.meta.width) } : {}),
      ...(response.meta?.height ? { height: Number(response.meta.height) } : {}),
    };
  }

  async previewContent(org: string, repo: string, path: string): Promise<DAOperationResponse> {
    const endpoint = `/${org}/sites/${repo}/preview/${path}`;
    const raw = await this.request<AemPreviewLiveResponse>(endpoint, { method: 'POST' });
    return mapPreviewLiveResponse(raw, org, repo, path);
  }

  async unpreviewContent(org: string, repo: string, path: string): Promise<DAOperationResponse> {
    const endpoint = `/${org}/sites/${repo}/preview/${path}`;
    await this.request<unknown>(endpoint, { method: 'DELETE' });
    return { success: true, path };
  }

  async publishContent(org: string, repo: string, path: string): Promise<DAOperationResponse> {
    const endpoint = `/${org}/sites/${repo}/live/${path}`;
    const raw = await this.request<AemPreviewLiveResponse>(endpoint, { method: 'POST' });
    return mapPreviewLiveResponse(raw, org, repo, path);
  }

  async unpublishContent(org: string, repo: string, path: string): Promise<DAOperationResponse> {
    const endpoint = `/${org}/sites/${repo}/live/${path}`;
    await this.request<unknown>(endpoint, { method: 'DELETE' });
    return { success: true, path };
  }

  /**
   * Preview, live and index state of a page.
   */
  async getStatus(org: string, repo: string, path: string): Promise<unknown> {
    return this.request<unknown>(`/${org}/sites/${repo}/status/${path}`);
  }

  /**
   * The site configuration (config service), or one of its sub-configurations
   * such as `content.json` or `content/query.yaml`.
   */
  async getSiteConfig(org: string, repo: string, configPath?: string): Promise<unknown> {
    const endpoint = configPath
      ? `/${org}/sites/${repo}/config/${configPath}`
      : `/${org}/sites/${repo}/config.json`;
    return this.request<unknown>(endpoint);
  }

  /**
   * Create (PUT) or update (POST) a sub-configuration of the site.
   */
  async updateSiteConfig(
    org: string,
    repo: string,
    configPath: string,
    content: string,
    contentType: string,
    method: SiteConfigWriteMethod = 'POST',
  ): Promise<unknown> {
    return this.request<unknown>(`/${org}/sites/${repo}/config/${configPath}`, {
      method,
      body: content,
      headers: { 'Content-Type': contentType },
    });
  }
}
