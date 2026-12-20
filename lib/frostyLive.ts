import { SITE } from '@/lib/site';

// FROSTY's live market numbers on the landing page (founder 2026-12-09), from BaseStonk's free
// launchpad API (no key). The page fetches on the server and Next caches the answer for
// FROSTY_LIVE_REVALIDATE_S, so visitors never call BaseStonk and we stay far under its limit of
// 1,500 cost units per 5 minutes per IP. Any failure gives null, and the section hides the numbers.
export const FROSTY_LIVE_URL = `https://api.basestonk.io/api/v1/launchpad/tokens/${SITE.frostyToken}`;
// Founder 2026-12-19: the USDC paid to holders so far. Only BaseStonk's facts snapshot carries it
// (`paidToHolders`, from the distributor's Delivered events); it costs 5 of the 1,500 units.
export const FROSTY_FACTS_URL = `${FROSTY_LIVE_URL}/facts`;
export const FROSTY_LIVE_REVALIDATE_S = 60;
const TIMEOUT_MS = 5000;

export type FrostyLive = {
	priceUsd: number;
	marketcapUsd: number;
	holders: number;
	volume24hUsd: number;
	// FROSTY sent to the burn address, in whole FROSTY (2026-12-11: the weekly buyback burns there).
	// Null when BaseStonk leaves it out: the rest of the row still shows.
	burnedFrosty: number | null;
	// USDC paid to holders since launch and how many wallets got it. Null when the facts snapshot
	// failed or is invalid: the rest of the row still shows.
	paidToHolders: HolderPayouts | null;
};

export type HolderPayouts = {
	usd: number;
	wallets: number;
};

function amount(value: unknown): number | null {
	return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

/** BaseStonk's `burnedTotal`, a wei string equal to FROSTY balanceOf(0x…dEaD) on chain (checked 2026-12-11). */
function burned(value: unknown): number | null {
	if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
	return Number(BigInt(value)) / 1e18;
}

function isFrosty(address: unknown): boolean {
	return typeof address === 'string' && address.toLowerCase() === SITE.frostyToken.toLowerCase();
}

/** The holder payouts in BaseStonk's facts snapshot, or null when it isn't FROSTY's or a number is invalid. */
export function parseHolderPayouts(body: unknown): HolderPayouts | null {
	const facts = body as { address?: unknown; paidToHolders?: { usd?: unknown; wallets?: unknown } } | null;
	if (!facts || !isFrosty(facts.address)) return null;
	const usd = amount(facts.paidToHolders?.usd);
	const wallets = amount(facts.paidToHolders?.wallets);
	if (usd === null || wallets === null || !Number.isInteger(wallets)) return null;
	return { usd, wallets };
}

/**
 * The numbers we show, or null when the token answer isn't FROSTY's record or a number is missing
 * or invalid. `facts` is the facts snapshot; a bad one only drops the holder payouts.
 */
export function parseFrostyLive(body: unknown, facts: unknown = null): FrostyLive | null {
	const token = (body as { token?: Record<string, unknown> } | null)?.token;
	if (!token || !isFrosty(token.address)) return null;
	const priceUsd = amount(token.priceUsd);
	const marketcapUsd = amount(token.marketcapUsd);
	const holders = amount(token.holders);
	const volume24hUsd = amount(token.volume24hUsd);
	if (priceUsd === null || marketcapUsd === null || holders === null || volume24hUsd === null) return null;
	if (!Number.isInteger(holders)) return null;
	return {
		priceUsd,
		marketcapUsd,
		holders,
		volume24hUsd,
		burnedFrosty: burned(token.burnedTotal),
		paidToHolders: parseHolderPayouts(facts),
	};
}

/** The parsed JSON body, or null on an error status, a failed or timed-out request, or a body that isn't JSON. */
async function fetchJson(url: string): Promise<unknown> {
	try {
		const res = await fetch(url, {
			next: { revalidate: FROSTY_LIVE_REVALIDATE_S },
			signal: AbortSignal.timeout(TIMEOUT_MS),
		});
		if (!res.ok) return null;
		return await res.json();
	} catch {
		return null;
	}
}

export async function getFrostyLive(): Promise<FrostyLive | null> {
	const [token, facts] = await Promise.all([fetchJson(FROSTY_LIVE_URL), fetchJson(FROSTY_FACTS_URL)]);
	return parseFrostyLive(token, facts);
}
