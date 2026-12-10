export interface ShopStore {
  kind?: string;
  put(key: string, value: unknown, options?: { once?: boolean; ttlSeconds?: number }): Promise<boolean>;
  get(key: string): Promise<unknown>;
  list(prefix: string): Promise<string[]>;
  del?(key: string): Promise<boolean>;
  count?(adds: Array<[string, number, number]>): Promise<number[]>;
  counters?(keys: string[]): Promise<Array<number | null>>;
}

export interface CatalogItem {
  sku: string;
  name: string;
  priceCcd: string;
}

export interface SponsorAccount {
  address: string;
  signingKey: string;
}

export interface ShopNetworkConfig {
  network: 'testnet' | 'mainnet';
  payments: boolean;
  chainId: string | null;
  registry: { url: string; network: 'testnet' | 'mainnet'; contract: { index: number; subindex: number; standard: string } };
  verifier: { url: string | null; identityProvider: number | null };
  walletProxy: string | null;
}

export interface ReadinessItem {
  id: string;
  ready: boolean;
  blocking: boolean;
  note: string;
}

export interface GrantBook {
  ttlMs: number;
  record(input: { shop: string; agentId: string | number; nonce: string; issuedAt: string; credId?: string | null }): Promise<{ id: string; status: string; revokedAt?: string | null }>;
  revoke(input: { shop: string; agentId: string | number; nonce: string; issuedAt: string; credId?: string | null }): Promise<{ id: string; status: 'revoked'; revokedAt: string }>;
  inspect(input: { shop: string; agentId: string | number; nonce: string; issuedAt: string }): Promise<{ id: string; status: string }>;
}

export interface ReplayGuard {
  ttlMs: number;
  claim(input: { shop: string; nonce: string; agentId: string | number }): Promise<{ ok: boolean; reason?: string }>;
  release(input: { shop: string; nonce: string }): Promise<boolean>;
  markSubmitted(input: { shop: string; nonce: string; hash?: string | null }): Promise<boolean>;
}

export interface SpendingLedger {
  spent(input: { agentId: string | number; asset?: string; kind?: 'hour' | 'day' | 'week' | 'month' }): Promise<bigint>;
  charge(input: { agentId: string | number; asset?: string; amount: bigint; nonce: string; caps: Partial<Record<'hour' | 'day' | 'week' | 'month', bigint>> }): Promise<{ ok: boolean; kind?: string; spent?: string; cap?: string; amount?: string; reason?: string }>;
  release(input: { agentId: string | number; asset?: string; amount: bigint; nonce: string }): Promise<boolean>;
}

export interface Shop {
  key: string;
  policy: { fact: string; noun: string; name: string };
  sponsor: string;
  sponsorPublicKey: string;
  info(): Record<string, unknown>;
  catalog(): CatalogItem[];
  grantOf(agentId: string | number, token: string | undefined): Record<string, unknown> | null;
  checkout(input: { agentId: string | number; items: Array<{ sku: string; qty?: number }>; grant?: string; pay?: string }): Promise<{ status: number; headers?: Record<string, string>; body: Record<string, unknown> }>;
  grant(input: { agentId: string | number; request: string; presentation: string | Record<string, unknown>; audit?: unknown }): Promise<{ ok: boolean; line: string; grant?: { token: string; expiresAt?: string; provedAt: string } }>;
  revokeGrant(input: { agentId: string | number; grant: string }): Promise<{ ok: true; status: 'revoked'; grantId: string; revokedAt: string }>;
  pay(input: { order: string; paymentHeader?: string; grant?: string }): Promise<{ status: number; body: Record<string, unknown> }>;
  receipt(hash: string): Promise<Record<string, unknown> | null>;
}

export interface CreateShopOptions {
  key: string;
  policy?: unknown;
  catalog: CatalogItem[];
  token?: string;
  tokenPayTo?: string | null;
  sponsor: SponsorAccount;
  secret?: string;
  network?: 'testnet' | 'mainnet';
  config?: ShopNetworkConfig;
  read?: (tool: string, args?: Record<string, unknown>) => Promise<unknown>;
  verify?: (presentation: string) => Promise<{ status: number; text: string }>;
  lookup?: { holderOf: (credId: string) => Promise<string | undefined> };
  consent?: (input: { shop: string; agentId: string | number; fact?: string }) => Promise<boolean>;
  limits?: (input: { agentId: string | number; asset?: string }) => Promise<{ perPaymentMicroCcd: bigint; perDayMicroCcd: bigint } | null>;
  spentToday?: (input: { agentId?: string | number; payer?: string; asset?: string }) => Promise<bigint>;
  sponsorFloorCcd?: string;
  sponsorBalance?: (address: string) => Promise<bigint>;
  onRecord?: (record: unknown) => void;
  now?: () => number;
  grants?: GrantBook | null;
  replay?: ReplayGuard | null;
  spending?: SpendingLedger | null;
  windows?: { hour?: bigint; day?: bigint | true; week?: bigint; month?: bigint } | null;
  grantTtlMs?: number | null;
}

export function createShop(options: CreateShopOptions): Shop;
export function shopHandler(shop: { key: string; grant?: (body: unknown) => Promise<{ ok: boolean }>; revokeGrant?: (body: unknown) => Promise<unknown> }, options?: { basePath?: string; allow?: (route: string, ip: string) => boolean }): (req: unknown, res: unknown, pathname?: string) => Promise<boolean>;

export function shopConfig(options?: { network?: 'testnet' | 'mainnet' }): ShopNetworkConfig;
export function configSeparated(config: ShopNetworkConfig): { ok: boolean; note: string };
export function mainnetReadiness(options?: { config?: ShopNetworkConfig; features?: { grants?: boolean; replay?: boolean; windows?: boolean } }): { network: string | null; ready: boolean; items: ReadinessItem[] };

export function grantBook(options: { store: ShopStore; now?: () => number; ttlMs?: number }): GrantBook;
export function grantIdOf(input: { shop: string; agentId: string | number; nonce: string; issuedAt: string }): string;
export function replayGuard(options: { store: ShopStore; now?: () => number; ttlMs?: number }): ReplayGuard;
export function replayDecision(claim: { ok: boolean; reason?: string } | null): { status: number; line: string } | null;
export function spendingLedger(options: { store: ShopStore; now?: () => number; shop: string }): SpendingLedger;
export function windowId(kind: 'hour' | 'day' | 'week' | 'month', at: string | number | Date): string;
export function windowRefusal(input: { agent: string; kind: string; spent: bigint | string; amount: bigint | string; cap: bigint | string; unit: string; noun: string }): { line: string; reason: string };

export function memoryStore(): ShopStore;
export function fileStore(dir?: string): ShopStore;
export function registerShop(def: { key: string; name: string; fact: string }): { fact: string; name: string };
export const SHOP_NETWORKS: { testnet: ShopNetworkConfig; mainnet: ShopNetworkConfig };
export const TESTNET_REGISTRY: { index: number; subindex: number; standard: string };
export const MAINNET_REGISTRY: { index: number; subindex: number; standard: string };
export const NETWORK: string;
export const GRANT_TTL_MS: number;
export const WINDOW_KINDS: readonly ['hour', 'day', 'week', 'month'];
