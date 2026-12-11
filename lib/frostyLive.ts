import { SITE } from '@/lib/site';

// FROSTY's live market numbers on the landing page (founder 2026-12-09), from BaseStonk's free
// launchpad API (no key). The page fetches on the server and Next caches the answer for
// FROSTY_LIVE_REVALIDATE_S, so visitors never call BaseStonk and we stay far under its limit of
// 1,500 cost units per 5 minutes per IP. Any failure gives null, and the section hides the numbers.
export const FROSTY_LIVE_URL = `https://api.basestonk.io/api/v1/launchpad/tokens/${SITE.frostyToken}`;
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
};

function amount(value: unknown): number | null {
	return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

/** BaseStonk's `burnedTotal`, a wei string equal to FROSTY balanceOf(0x…dEaD) on chain (checked 2026-12-11). */
function burned(value: unknown): number | null {
	if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
	return Number(BigInt(value)) / 1e18;
}

/** The numbers we show, or null when the answer isn't FROSTY's record or a number is missing or invalid. */
export function parseFrostyLive(body: unknown): FrostyLive | null {
	const token = (body as { token?: Record<string, unknown> } | null)?.token;
	if (!token || typeof token.address !== 'string') return null;
	if (token.address.toLowerCase() !== SITE.frostyToken.toLowerCase()) return null;
	const priceUsd = amount(token.priceUsd);
	const marketcapUsd = amount(token.marketcapUsd);
	const holders = amount(token.holders);
	const volume24hUsd = amount(token.volume24hUsd);
	if (priceUsd === null || marketcapUsd === null || holders === null || volume24hUsd === null) return null;
	if (!Number.isInteger(holders)) return null;
	return { priceUsd, marketcapUsd, holders, volume24hUsd, burnedFrosty: burned(token.burnedTotal) };
}

export async function getFrostyLive(): Promise<FrostyLive | null> {
	try {
		const res = await fetch(FROSTY_LIVE_URL, {
			next: { revalidate: FROSTY_LIVE_REVALIDATE_S },
			signal: AbortSignal.timeout(TIMEOUT_MS),
		});
		if (!res.ok) return null;
		return parseFrostyLive(await res.json());
	} catch {
		return null;
	}
}
