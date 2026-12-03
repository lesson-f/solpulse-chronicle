import type { SolanaHeartbeat, TokenAuthorityStatus } from "../shared/types.ts";

interface RpcEpochResult {
  epoch: number;
  slotIndex: number;
  slotsInEpoch: number;
  absoluteSlot: number;
  blockHeight: number;
  transactionCount?: number;
}

interface ParsedAccountValue {
  data?: {
    program?: string;
    parsed?: {
      type?: string;
      info?: {
        mintAuthority?: string | null;
        freezeAuthority?: string | null;
        decimals?: number;
      };
    };
  };
}

interface CachedAuthority {
  value: TokenAuthorityStatus;
  expiresAt: number;
}

const DEFAULT_SOLANA_RPC = "https://api.mainnet-beta.solana.com";

export function getSolanaRpcUrl(): string {
  return (process.env.SOLANA_RPC_URL || DEFAULT_SOLANA_RPC).trim() || DEFAULT_SOLANA_RPC;
}

export function getRedactedRpcUrl(): string {
  try {
    const u = new URL(getSolanaRpcUrl());
    return `${u.protocol}//${u.host}${u.pathname === "/" ? "" : "/..."}`;
  } catch {
    return DEFAULT_SOLANA_RPC;
  }
}

async function rpcCall<T>(method: string, params: unknown[] = []): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_500);
  try {
    const res = await fetch(getSolanaRpcUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "SolPulseChronicle/1.0",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method,
        params,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Solana RPC HTTP ${res.status}`);
    }
    const body = (await res.json()) as { result?: T; error?: { message?: string } };
    if (body.error) {
      throw new Error(body.error.message || "Solana RPC error");
    }
    if (body.result === undefined) {
      throw new Error("Empty Solana RPC result");
    }
    return body.result;
  } finally {
    clearTimeout(timer);
  }
}

export class SolanaRpcClient {
  private heartbeatCache: { value: SolanaHeartbeat; expiresAt: number } | null = null;
  private authorityCache = new Map<string, CachedAuthority>();

  async fetchHeartbeat(forceRefresh = false): Promise<SolanaHeartbeat> {
    const now = Date.now();
    if (!forceRefresh && this.heartbeatCache && this.heartbeatCache.expiresAt > now) {
      return this.heartbeatCache.value;
    }

    try {
      const epochInfo = await rpcCall<RpcEpochResult>("getEpochInfo", [{ commitment: "confirmed" }]);
      const epochProgressPct =
        epochInfo.slotsInEpoch > 0
          ? Math.min(100, Math.max(0, (epochInfo.slotIndex / epochInfo.slotsInEpoch) * 100))
          : 0;

      const value: SolanaHeartbeat = {
        epoch: epochInfo.epoch,
        slotIndex: epochInfo.slotIndex,
        slotsInEpoch: epochInfo.slotsInEpoch,
        absoluteSlot: epochInfo.absoluteSlot,
        blockHeight: epochInfo.blockHeight,
        transactionCount: epochInfo.transactionCount ?? null,
        epochProgressPct,
        rpcHealthy: true,
        fetchedAt: new Date().toISOString(),
      };
      this.heartbeatCache = { value, expiresAt: now + 35_000 };
      return value;
    } catch {
      if (this.heartbeatCache) {
        return this.heartbeatCache.value;
      }
      return {
        epoch: 0,
        slotIndex: 0,
        slotsInEpoch: 432_000,
        absoluteSlot: 0,
        blockHeight: 0,
        transactionCount: null,
        epochProgressPct: 0,
        rpcHealthy: false,
        fetchedAt: new Date().toISOString(),
      };
    }
  }

  async sampleMintAuthorities(
    mintAddresses: string[]
  ): Promise<Record<string, TokenAuthorityStatus>> {
    const uniqueMints = Array.from(
      new Set(
        mintAddresses
          .map((m) => (m || "").trim())
          .filter((m) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(m))
      )
    );

    const results: Record<string, TokenAuthorityStatus> = {};
    const toFetch: string[] = [];
    const now = Date.now();

    for (const mint of uniqueMints) {
      const cached = this.authorityCache.get(mint);
      if (cached && cached.expiresAt > now) {
        results[mint] = cached.value;
      } else {
        toFetch.push(mint);
      }
    }

    // Batch in chunks of 16 to respect public RPC payload limits
    for (let i = 0; i < toFetch.length; i += 16) {
      const chunk = toFetch.slice(i, i + 16);
      try {
        const res = await rpcCall<{ value: Array<ParsedAccountValue | null> }>(
          "getMultipleAccounts",
          [chunk, { encoding: "jsonParsed", commitment: "confirmed" }]
        );

        chunk.forEach((mint, idx) => {
          const acc = res.value?.[idx] ?? null;
          const programRaw = acc?.data?.program;
          const info = acc?.data?.parsed?.info;
          const program: TokenAuthorityStatus["program"] =
            programRaw === "spl-token-2022"
              ? "spl-token-2022"
              : programRaw === "spl-token"
                ? "spl-token"
                : "unknown";

          const status: TokenAuthorityStatus = info
            ? {
                mint,
                program,
                mintAuthority: info.mintAuthority ?? null,
                freezeAuthority: info.freezeAuthority ?? null,
                mintAuthorityRenounced: info.mintAuthority === null,
                freezeAuthorityRenounced: info.freezeAuthority === null,
                decimals: typeof info.decimals === "number" ? info.decimals : null,
                checked: true,
              }
            : {
                mint,
                program: "unknown",
                mintAuthority: null,
                freezeAuthority: null,
                mintAuthorityRenounced: null,
                freezeAuthorityRenounced: null,
                decimals: null,
                checked: false,
              };

          results[mint] = status;
          this.authorityCache.set(mint, { value: status, expiresAt: now + 600_000 });
        });
      } catch {
        for (const mint of chunk) {
          results[mint] = {
            mint,
            program: "unknown",
            mintAuthority: null,
            freezeAuthority: null,
            mintAuthorityRenounced: null,
            freezeAuthorityRenounced: null,
            decimals: null,
            checked: false,
          };
        }
      }
    }

    return results;
  }
}

export const solanaRpcClient = new SolanaRpcClient();
