// Client
export { XriftClient } from './client.js';
export type { XriftClientConfig } from './client.js';

// Config
export {
  parseWorldConfig,
  parseItemConfig,
  filterFiles,
  DEFAULT_IGNORE_PATTERNS,
} from './config.js';
export type {
  XriftConfig,
  XriftWorldConfig,
  XriftItemConfig,
} from './config.js';

// Hash
export { calculateContentHash } from './hash.js';

// MIME
export { getMimeType } from './utils/mime.js';

// Errors
export {
  XriftSdkError,
  XriftApiError,
  XriftAuthError,
  XriftNetworkError,
} from './errors.js';

// Types
export type {
  PhysicsConfig,
  CameraConfig,
  OutputBufferType,
  EngineVersion,
  SignedUrlResponse,
  FileData,
  UploadFile,
  UploadProgress,
  WorldPermissions,
  CreateWorldRequest,
  CreateWorldResponse,
  WorldUploadUrlsRequest,
  WorldUploadUrlsResponse,
  CompleteWorldUploadRequest,
  CompleteWorldUploadResponse,
  WorldUploadOptions,
  WorldUploadResult,
  ItemPermissions,
  CreateItemRequest,
  CreateItemResponse,
  ItemUploadUrlsRequest,
  ItemUploadUrlsResponse,
  CompleteItemUploadRequest,
  CompleteItemUploadResponse,
  ItemUploadOptions,
  ItemUploadResult,
} from './types/index.js';
