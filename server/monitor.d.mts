import type { IncomingMessage, ServerResponse } from 'node:http';

export interface MonitorServiceLike {
  start(): Promise<void>;
  dispose(): void;
}

export class MonitorService implements MonitorServiceLike {
  constructor(options?: { dataDir?: string });
  start(): Promise<void>;
  dispose(): void;
}

export const OFFICIAL_REPO_NAME: string;
export function isRootLicensePath(filePath: string): boolean;
export function matchMitncLicense(text: string): boolean;
export function handleApiRequest(
  service: MonitorService,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<boolean>;
