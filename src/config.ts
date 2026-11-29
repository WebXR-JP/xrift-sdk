import type {
  PhysicsConfig,
  CameraConfig,
  OutputBufferType,
  RendererType,
} from './types/common.js';
import type { WorldPermissions } from './types/worlds.js';
import type { ItemPermissions } from './types/items.js';
import { XriftSdkError } from './errors.js';
import { isUuid } from './utils/uuid.js';

// --- Types ---

export interface XriftWorldConfig {
  type: 'world';
  distDir: string;
  name: string;
  description?: string;
  thumbnailPath?: string;
  ignore: string[];
  physics?: PhysicsConfig;
  camera?: CameraConfig;
  permissions?: WorldPermissions;
  outputBufferType?: OutputBufferType;
  renderer?: RendererType;
  /**
   * ワールドに最初から置くアイテム（<Item itemId>）の id の一覧。
   * ここに無い itemId は本番では読まれない（入室時の先読みと訪問者の解決がこの一覧から行われる）
   */
  items?: string[];
}

export interface XriftItemConfig {
  type: 'item';
  distDir: string;
  name: string;
  description?: string;
  thumbnailPath?: string;
  ignore: string[];
  permissions?: ItemPermissions;
  supportedRenderers?: RendererType[];
}

export type XriftConfig = XriftWorldConfig | XriftItemConfig;

// --- Constants ---

export const DEFAULT_IGNORE_PATTERNS = ['__federation_shared_*.js'];
const VALID_RENDERER_TYPES: readonly RendererType[] = ['webgl', 'webgpu'];

// --- Functions ---

function isValidRendererType(value: unknown): value is RendererType {
  return typeof value === 'string' && (VALID_RENDERER_TYPES as readonly string[]).includes(value);
}

function parseWorldRenderer(raw: unknown): RendererType | undefined {
  if (raw === undefined) return undefined;
  if (!isValidRendererType(raw)) {
    throw new XriftSdkError('world.renderer must be "webgl" or "webgpu"');
  }
  return raw;
}

function parseItemSupportedRenderers(raw: unknown): RendererType[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new XriftSdkError(
      'item.supportedRenderers must be a non-empty array of "webgl" or "webgpu"',
    );
  }
  const result: RendererType[] = [];
  for (const value of raw) {
    if (!isValidRendererType(value)) {
      throw new XriftSdkError(
        `item.supportedRenderers contains an invalid renderer: ${String(value)}`,
      );
    }
    if (!result.includes(value)) result.push(value);
  }
  return result;
}

/**
 * world.items（最初から置くアイテムの id）を検証する。
 * 形だけここで見る（実在と利用権はサーバーが見る）。重複は1つにまとめる
 */
function parseWorldItems(raw: unknown): string[] | undefined {
  if (raw === undefined) return undefined;
  if (!Array.isArray(raw)) {
    throw new XriftSdkError('world.items must be an array of item ids');
  }
  const ids: string[] = [];
  for (const value of raw) {
    if (!isUuid(value)) {
      throw new XriftSdkError(`world.items contains an invalid item id: ${String(value)}`);
    }
    if (!ids.includes(value)) ids.push(value);
  }
  return ids;
}

function parseJson(json: string): Record<string, unknown> {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new XriftSdkError('Invalid JSON in xrift.json');
  }

  if (typeof raw !== 'object' || raw === null) {
    throw new XriftSdkError('xrift.json must be a JSON object');
  }

  return raw as Record<string, unknown>;
}

/**
 * xrift.json の JSON 文字列をパースしてワールド設定を返す。
 * "world" キーが存在しない場合はエラーをスローする。
 */
export function parseWorldConfig(json: string): XriftWorldConfig {
  const root = parseJson(json);

  if (!root.world) {
    throw new XriftSdkError(
      'xrift.json does not contain a "world" key',
    );
  }

  const raw = root.world;
  if (typeof raw !== 'object' || raw === null) {
    throw new XriftSdkError('"world" must be an object');
  }

  const obj = raw as Record<string, unknown>;

  if (typeof obj.distDir !== 'string' || !obj.distDir) {
    throw new XriftSdkError('"world.distDir" is required');
  }

  return {
    type: 'world',
    distDir: normalizePath(obj.distDir),
    name: typeof obj.title === 'string' && obj.title ? obj.title : 'Untitled',
    description:
      typeof obj.description === 'string' ? obj.description : undefined,
    thumbnailPath:
      typeof obj.thumbnailPath === 'string' ? obj.thumbnailPath : undefined,
    ignore: mergeIgnorePatterns(obj.ignore),
    physics: obj.physics as PhysicsConfig | undefined,
    camera: obj.camera as CameraConfig | undefined,
    permissions: obj.permissions as WorldPermissions | undefined,
    outputBufferType: obj.outputBufferType as OutputBufferType | undefined,
    renderer: parseWorldRenderer(obj.renderer),
    items: parseWorldItems(obj.items),
  };
}

/**
 * xrift.json の JSON 文字列をパースしてアイテム設定を返す。
 * "item" キーが存在しない場合はエラーをスローする。
 */
export function parseItemConfig(json: string): XriftItemConfig {
  const root = parseJson(json);

  if (!root.item) {
    throw new XriftSdkError(
      'xrift.json does not contain an "item" key',
    );
  }

  const raw = root.item;
  if (typeof raw !== 'object' || raw === null) {
    throw new XriftSdkError('"item" must be an object');
  }

  const obj = raw as Record<string, unknown>;

  if (typeof obj.distDir !== 'string' || !obj.distDir) {
    throw new XriftSdkError('"item.distDir" is required');
  }

  return {
    type: 'item',
    distDir: normalizePath(obj.distDir),
    name: typeof obj.title === 'string' && obj.title ? obj.title : 'Untitled',
    description:
      typeof obj.description === 'string' ? obj.description : undefined,
    thumbnailPath:
      typeof obj.thumbnailPath === 'string' ? obj.thumbnailPath : undefined,
    ignore: mergeIgnorePatterns(obj.ignore),
    permissions: obj.permissions as ItemPermissions | undefined,
    supportedRenderers: parseItemSupportedRenderers(obj.supportedRenderers),
  };
}

function mergeIgnorePatterns(raw: unknown): string[] {
  const userPatterns =
    Array.isArray(raw) ? raw.filter((p): p is string => typeof p === 'string') : [];
  const merged = [...DEFAULT_IGNORE_PATTERNS];
  for (const p of userPatterns) {
    if (!merged.includes(p)) {
      merged.push(p);
    }
  }
  return merged;
}

/** "./dist" → "dist", "dist/" → "dist", "." → "" */
function normalizePath(p: string): string {
  return p
    .replace(/^\.\//, '')
    .replace(/\/+$/, '')
    .replace(/^\.?$/, '');
}

/**
 * ignore パターンでファイルパスをフィルタリングする。
 * マッチしたファイルを除外し、残ったファイルパスを返す。
 */
export function filterFiles(
  filePaths: string[],
  ignorePatterns: string[],
): string[] {
  const patterns = ignorePatterns.map(normalizeSeparators);
  return filePaths.filter(
    (filePath) => !matchesIgnorePattern(normalizeSeparators(filePath), patterns),
  );
}

/**
 * パス区切りを `/` に揃える。
 *
 * Windows では `path.relative()` が `assets\\icon.png` のようなバックスラッシュ区切りを返すが、
 * ignore パターンは `/` 区切りで書かれるため、揃えないと一致しない。
 */
function normalizeSeparators(p: string): string {
  return p.replace(/\\/g, '/');
}

/**
 * ignore パターンを正規表現に変換する。
 *
 * globstar 接頭辞（アスタリスク2つ + スラッシュ）は「0階層以上のディレクトリ」を表す。
 * ここを素朴に `.*` へ置き換えると `/` が1つ以上必要になってしまい、
 * トップレベルのファイルに永久にマッチしなくなる。
 *
 * ワイルドカードはアスタリスクのみ。`?` は正規表現の量指定子として解釈されないよう
 * エスケープしてリテラル扱いにする（ワイルドカード化すると除外が増える方向に働き、
 * 必要なファイルがアップロードから漏れる）。
 */
function globToRegExp(pattern: string): RegExp {
  const source = pattern
    .replace(/[.+^${}()|[\]\\?]/g, '\\$&')
    .split('**/')
    .map((segment) => segment.replace(/\*/g, '.*'))
    .join('(?:.*/)?');
  return new RegExp('^' + source + '$');
}

function matchesIgnorePattern(filePath: string, patterns: string[]): boolean {
  return patterns.some((pattern) => {
    const regex = globToRegExp(pattern);
    const fileName = filePath.split('/').pop() ?? filePath;
    return regex.test(filePath) || regex.test(fileName);
  });
}
