/**
 * AdminClient facade
 * Presents a single IAdminClient surface to the rest of da-mcp, routing
 * each call to the legacy DAAdminClient or the HLX6 AemAdminClient based
 * on isHlx6(org, repo).
 */

import { DAAdminClient } from '../da-admin/client';
import { AemAdminClient } from '../aem-admin/client';
import {
  DAListSourcesResponse,
  DASourceContent,
  DAVersionsResponse,
  DAMediaContent,
  DAMediaReference,
  DAOperationResponse,
  DATranslateConfig,
  DATranslationProject,
  DATranslationProjectEntry,
  DAAPIError,
  IAdminClient,
  ITranslationClient,
} from '../da-admin/types';
import { isHlx6 } from './detect';
import { buildDaUrl } from '../utils/path';

export interface AdminClientOptions {
  apiToken: string;
  daadminService: Fetcher;
  kv: KVNamespace;
  timeout?: number;
  hlxAdminBaseUrl?: string;
  aemApiBaseUrl?: string;
  imsProfileUrl?: string;
}

const DEFAULT_IMS_PROFILE_URL = 'https://ims-na1.adobelogin.com/ims/profile/v1';
const IMS_PROFILE_TIMEOUT_MS = 5000;

export class AdminClient implements IAdminClient, ITranslationClient {
  private legacy: DAAdminClient;

  private apiToken: string;

  private imsProfileUrl: string;

  private aem: AemAdminClient;

  private kv: KVNamespace;

  private hlxAdminBaseUrl?: string;

  constructor(options: AdminClientOptions) {
    this.legacy = new DAAdminClient({
      apiToken: options.apiToken,
      daadminService: options.daadminService,
      timeout: options.timeout,
    });
    this.aem = new AemAdminClient({
      apiToken: options.apiToken,
      baseUrl: options.aemApiBaseUrl,
      timeout: options.timeout,
    });
    this.kv = options.kv;
    this.hlxAdminBaseUrl = options.hlxAdminBaseUrl;
    this.apiToken = options.apiToken;
    this.imsProfileUrl = options.imsProfileUrl || DEFAULT_IMS_PROFILE_URL;
  }

  /**
   * Resolves the backend for a single call. Callers that also need the
   * EW-enabled check (createSource/updateSource) must reuse the returned
   * `hlx6` boolean rather than probing isHlx6 a second time — the ping is
   * a real network call for legacy (uncached) org/repos, and re-probing
   * doubled that portion of write latency and could theoretically
   * disagree with the first probe if a migration happened in between.
   */
  private async resolveClient(
    org: string,
    repo: string,
  ): Promise<{ client: IAdminClient; hlx6: boolean }> {
    const hlx6 = await isHlx6(org, repo, this.kv, { pingBaseUrl: this.hlxAdminBaseUrl });
    console.log(`AdminClient: routing ${org}/${repo} -> ${hlx6 ? 'AemAdminClient (api.aem.live)' : 'DAAdminClient (admin.da.live)'}`);
    return { client: hlx6 ? this.aem : this.legacy, hlx6 };
  }

  /**
   * Checks the org/site config's 'flags' sheet for `ew.enabled === 'true'`
   * (Experience Workspace), merging org-level and site-level flags with
   * site taking precedence — matching da-nx's own ewFlags.js convention.
   * Org-level flags always come from the legacy backend (there's no site
   * to probe HLX6 status with at the org level); site-level flags use the
   * `hlx6` result the caller already resolved via resolveClient(), not a
   * fresh probe. Not cached: this is a fresh config fetch on every call.
   */
  private async isExperienceWorkspaceEnabled(
    org: string,
    repo: string,
    hlx6: boolean,
  ): Promise<boolean> {
    const [orgFlags, siteFlags] = await Promise.all([
      this.legacy.getFlags(org),
      hlx6 ? this.aem.getFlags(org, repo) : this.legacy.getFlags(org, repo),
    ]);
    return { ...orgFlags, ...siteFlags }['ew.enabled'] === 'true';
  }

  /**
   * Resolves the da.live URL to return as editUrl for a create/update
   * result: .json paths always open in the sheet editor; otherwise the
   * Experience Workspace canvas editor if enabled for this org/repo,
   * falling back to the default document editor. Takes the already-
   * resolved `hlx6` boolean from resolveClient() rather than re-probing.
   */
  private async resolveAuthoringUrl(
    org: string,
    repo: string,
    path: string,
    hlx6: boolean,
  ): Promise<string> {
    if (path.toLowerCase().endsWith('.json')) {
      return buildDaUrl(org, repo, path, 'sheet');
    }
    const ewEnabled = await this.isExperienceWorkspaceEnabled(org, repo, hlx6);
    return buildDaUrl(org, repo, path, ewEnabled ? 'canvas' : 'edit');
  }

  /**
   * Overrides result.editUrl with the sheet#/canvas#-aware URL, but never
   * lets a failure here (e.g. a transient KV error inside isHlx6) fail the
   * whole call — the write itself has already succeeded by this point, so
   * on any error we just keep the underlying client's own plain edit# URL
   * instead of throwing.
   */
  private async withResolvedEditUrl(
    result: DAOperationResponse,
    org: string,
    repo: string,
    path: string,
    hlx6: boolean,
  ): Promise<DAOperationResponse> {
    try {
      return { ...result, editUrl: await this.resolveAuthoringUrl(org, repo, path, hlx6) };
    } catch (error) {
      console.log('AdminClient: resolveAuthoringUrl failed, keeping the default editUrl:', error);
      return result;
    }
  }

  async listSources(org: string, repo: string, path?: string): Promise<DAListSourcesResponse> {
    const { client } = await this.resolveClient(org, repo);
    return client.listSources(org, repo, path as string);
  }

  async getSource(org: string, repo: string, path: string): Promise<DASourceContent> {
    const { client } = await this.resolveClient(org, repo);
    return client.getSource(org, repo, path);
  }

  async createSource(
    org: string,
    repo: string,
    path: string,
    content: string,
    contentType?: string,
  ): Promise<DAOperationResponse> {
    const { client, hlx6 } = await this.resolveClient(org, repo);
    const result = await client.createSource(org, repo, path, content, contentType);
    return this.withResolvedEditUrl(result, org, repo, path, hlx6);
  }

  async updateSource(
    org: string,
    repo: string,
    path: string,
    content: string,
    contentType?: string,
  ): Promise<DAOperationResponse> {
    const { client, hlx6 } = await this.resolveClient(org, repo);
    const result = await client.updateSource(org, repo, path, content, contentType);
    return this.withResolvedEditUrl(result, org, repo, path, hlx6);
  }

  async deleteSource(org: string, repo: string, path: string): Promise<DAOperationResponse> {
    const { client } = await this.resolveClient(org, repo);
    return client.deleteSource(org, repo, path);
  }

  async copyContent(
    org: string,
    repo: string,
    sourcePath: string,
    destinationPath: string,
  ): Promise<DAOperationResponse> {
    const { client } = await this.resolveClient(org, repo);
    return client.copyContent(org, repo, sourcePath, destinationPath);
  }

  async moveContent(
    org: string,
    repo: string,
    sourcePath: string,
    destinationPath: string,
  ): Promise<DAOperationResponse> {
    const { client } = await this.resolveClient(org, repo);
    return client.moveContent(org, repo, sourcePath, destinationPath);
  }

  async getVersions(org: string, repo: string, path: string): Promise<DAVersionsResponse> {
    const { client } = await this.resolveClient(org, repo);
    return client.getVersions(org, repo, path);
  }

  async createVersion(
    org: string,
    repo: string,
    path: string,
    label?: string,
  ): Promise<DAOperationResponse> {
    const { client } = await this.resolveClient(org, repo);
    return client.createVersion(org, repo, path, label);
  }

  async getVersion(
    org: string,
    repo: string,
    path: string,
    versionId: string,
  ): Promise<DASourceContent> {
    const { client } = await this.resolveClient(org, repo);
    return client.getVersion(org, repo, path, versionId);
  }

  async lookupMedia(org: string, repo: string, mediaPath: string): Promise<DAMediaContent> {
    const { client } = await this.resolveClient(org, repo);
    return client.lookupMedia(org, repo, mediaPath);
  }

  async lookupFragment(
    org: string,
    repo: string,
    fragmentPath: string,
  ): Promise<DAMediaReference> {
    const { client } = await this.resolveClient(org, repo);
    return client.lookupFragment(org, repo, fragmentPath);
  }

  async uploadMedia(
    org: string,
    repo: string,
    path: string,
    base64Data: string,
    mimeType: string,
    fileName: string,
  ): Promise<DAOperationResponse> {
    const { client } = await this.resolveClient(org, repo);
    return client.uploadMedia(org, repo, path, base64Data, mimeType, fileName);
  }

  async previewContent(org: string, repo: string, path: string): Promise<DAOperationResponse> {
    const { client } = await this.resolveClient(org, repo);
    return client.previewContent(org, repo, path);
  }

  async unpreviewContent(org: string, repo: string, path: string): Promise<DAOperationResponse> {
    const { client } = await this.resolveClient(org, repo);
    return client.unpreviewContent(org, repo, path);
  }

  async publishContent(org: string, repo: string, path: string): Promise<DAOperationResponse> {
    const { client } = await this.resolveClient(org, repo);
    return client.publishContent(org, repo, path);
  }

  async unpublishContent(org: string, repo: string, path: string): Promise<DAOperationResponse> {
    const { client } = await this.resolveClient(org, repo);
    return client.unpublishContent(org, repo, path);
  }

  async getTranslateConfig(org: string, repo: string): Promise<DATranslateConfig | null> {
    const siteSheets = await this.legacy.getTranslateConfig(org, repo);
    if (siteSheets) return { scope: 'site', sheets: siteSheets };
    const orgSheets = await this.legacy.getTranslateConfig(org);
    if (orgSheets) return { scope: 'org', sheets: orgSheets };
    return null;
  }

  async createTranslationProject(
    org: string,
    repo: string,
    id: string,
    project: DATranslationProject,
  ): Promise<DAOperationResponse> {
    const path = `.da/translation/active/${id}.json`;
    return this.legacy.createSource(org, repo, path, JSON.stringify(project), 'application/json', { createOnly: true });
  }

  async listTranslationProjects(
    org: string,
    repo: string,
    archived: boolean,
  ): Promise<DATranslationProjectEntry[]> {
    const folder = `.da/translation/${archived ? 'archive' : 'active'}`;
    let items: unknown;
    try {
      items = await this.legacy.listSources(org, repo, folder);
    } catch (error) {
      if ((error as DAAPIError)?.status === 404) return [];
      throw error;
    }
    if (!Array.isArray(items)) return [];
    return items
      .filter((item) => typeof item?.path === 'string' && item.path.endsWith('.json'))
      .map((item) => ({
        id: item.path.split('/').pop().replace(/\.json$/, ''),
        lastModified: item.lastModified,
      }))
      .sort((a, b) => Number(b.id) - Number(a.id));
  }

  async getTranslationProject(
    org: string,
    repo: string,
    id: string,
    archived: boolean,
  ): Promise<any> {
    const path = `.da/translation/${archived ? 'archive' : 'active'}/${id}.json`;
    const project: unknown = await this.legacy.getSource(org, repo, path);
    return typeof project === 'string' ? JSON.parse(project) : project;
  }

  async getUserEmail(): Promise<string | undefined> {
    try {
      const response = await fetch(this.imsProfileUrl, {
        headers: { Authorization: `Bearer ${this.apiToken}` },
        signal: AbortSignal.timeout(IMS_PROFILE_TIMEOUT_MS),
      });
      if (!response.ok) return undefined;
      const profile = await response.json() as { email?: unknown };
      return typeof profile.email === 'string' && profile.email ? profile.email : undefined;
    } catch {
      return undefined;
    }
  }
}
