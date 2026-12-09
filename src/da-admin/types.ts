/**
 * TypeScript types for DA Admin API
 */

export interface DASource {
  name: string;
  path: string;
  type: 'file' | 'directory';
  lastModified?: string;
  size?: number;
}

export interface DAListSourcesResponse {
  sources: DASource[];
  path: string;
  org: string;
  repo: string;
}

export interface DASourceContent {
  path: string;
  content: string;
  contentType?: string;
  lastModified?: string;
  etag?: string;
}

export interface DAVersion {
  timestamp: number;
  path: string;
  url?: string;
  users: {email: string}[];
}

export interface DAVersionsResponse {
  versions: DAVersion[];
}

export interface DAConfig {
  [key: string]: any;
}

export interface DAMediaReference {
  path: string;
  url: string;
  alt?: string;
  width?: number;
  height?: number;
}

export interface DAMediaContent {
  data: string; // base64-encoded binary data
  mimeType: string;
}

export interface DAFragmentReference {
  path: string;
  fragment: string;
  content?: string;
}

export interface DAOperationResponse {
  success: boolean;
  message?: string;
  path?: string;
  editUrl?: string;
  previewUrl?: string;
  liveUrl?: string;
  url?: string;
  width?: number;
  height?: number;
}

export interface DAAdminClientOptions {
  apiToken: string;
  daadminService: Fetcher;
  timeout?: number;
}

export interface DAAPIError {
  status: number;
  message: string;
  details?: any;
  backend?: 'da-admin' | 'aem-admin';
}

/** A da-nx loc app project file, stored at /{org}/{site}/.da/translation/active/{id}.json. */
export interface DATranslationProject {
  org: string;
  site: string;
  title: string;
  view: string;
  urls: { suppliedPath: string }[];
  modifiedDate: number;
  createdBy?: string;
  modifiedBy?: string;
}

/** A project file entry from the loc app's active or archive folder. */
export interface DATranslationProjectEntry {
  id: string;
  lastModified?: number;
}

export interface DATranslateConfig {
  scope: 'site' | 'org';
  sheets: Record<string, any>;
}

/**
 * Translation helpers. These always use the legacy admin.da.live backend because the
 * da-nx loc app reads and writes its project files and translate.json there directly.
 */
export interface ITranslationClient {
  getTranslateConfig(org: string, repo: string): Promise<DATranslateConfig | null>;
  createTranslationProject(
    org: string,
    repo: string,
    id: string,
    project: DATranslationProject,
  ): Promise<DAOperationResponse>;
  getUserEmail(): Promise<string | undefined>;
  listTranslationProjects(
    org: string,
    repo: string,
    archived: boolean,
  ): Promise<DATranslationProjectEntry[]>;
  getTranslationProject(org: string, repo: string, id: string, archived: boolean): Promise<any>;
}

export interface IAdminClient {
  listSources(org: string, repo: string, path?: string): Promise<DAListSourcesResponse>;
  getSource(org: string, repo: string, path: string): Promise<DASourceContent>;
  createSource(
    org: string,
    repo: string,
    path: string,
    content: string,
    contentType?: string,
  ): Promise<DAOperationResponse>;
  updateSource(
    org: string,
    repo: string,
    path: string,
    content: string,
    contentType?: string,
  ): Promise<DAOperationResponse>;
  deleteSource(org: string, repo: string, path: string): Promise<DAOperationResponse>;
  copyContent(
    org: string,
    repo: string,
    sourcePath: string,
    destinationPath: string,
  ): Promise<DAOperationResponse>;
  moveContent(
    org: string,
    repo: string,
    sourcePath: string,
    destinationPath: string,
  ): Promise<DAOperationResponse>;
  getVersions(org: string, repo: string, path: string): Promise<DAVersionsResponse>;
  createVersion(
    org: string,
    repo: string,
    path: string,
    label?: string,
  ): Promise<DAOperationResponse>;
  getVersion(org: string, repo: string, path: string, versionId: string): Promise<DASourceContent>;
  lookupMedia(org: string, repo: string, mediaPath: string): Promise<DAMediaContent>;
  lookupFragment(org: string, repo: string, fragmentPath: string): Promise<DAMediaReference>;
  uploadMedia(
    org: string,
    repo: string,
    path: string,
    base64Data: string,
    mimeType: string,
    fileName: string,
  ): Promise<DAOperationResponse>;
  previewContent(org: string, repo: string, path: string): Promise<DAOperationResponse>;
  unpreviewContent(org: string, repo: string, path: string): Promise<DAOperationResponse>;
  publishContent(org: string, repo: string, path: string): Promise<DAOperationResponse>;
  unpublishContent(org: string, repo: string, path: string): Promise<DAOperationResponse>;
}
