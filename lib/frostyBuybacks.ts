import { unstable_cache } from 'next/cache';
import { SITE } from '@/lib/site';

// The weekly FROSTY buyback on the landing page (founder 2026-12-11): every Friday (founder 2026-12-11: good news
// before the weekend), half of the USDC fee income since the last buyback buys FROSTY from the pool and burns it, so
// a week ends at its buyback and the fees after it count for the next week (founder 2026-12-17: Monday-to-Monday
// weeks showed fees the buyback had not covered); stock-token fees stay in the
// treasury. Read live from Safe's public transaction API for the Treasury Safe, no key. Its limit is 5,000
// requests per ~30 days per IP (x-ratelimit headers, 2026-12-11), so finished days are fetched once and kept;
// only today and the outgoing list refresh, once an hour (founder 2026-12-11). Any failure gives null and the
// section hides the numbers: a partial sum is never shown.
//
// A buyback is seen as FROSTY the Safe sends to the burn address, and its cost as the Safe's USDC out in that same
// transaction. So the Safe batch must swap and burn in ONE Safe transaction (not a separate swap, such as Safe
// Wallet's own swap, which settles on its own), and send the FROSTY from the Safe in its own step, not straight from
// the swap to the burn address, or this page shows nothing or $0.00 spent (review 2026-12-11).
export const TREASURY_SAFE = '0x47b7702a4789912d0dfFDadC07c50395c293fF0A';
export const BURN_ADDRESS = '0x000000000000000000000000000000000000dEaD';
const USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';
// Never fee income: the founder's own wallets (the Safe's three signers), and Stockify's reward payout
// (STFY is held to earn stock rewards and never counts, founder 2026-12-10; same owner as STFY, checked 2026-12-11)
const NOT_FEES = [
	'0xaE51f2EfE70e57b994BE8F7f97C4dC824c51802a',
	'0x3765Db2f21382240A8eF5f5E5690A6958f473D27',
	'0x6a3194aA59843B1Bdd08003aaD79259DBdB39a3a',
	'0x4Ee35c658b8032a7577096B60bd51Ae9909E4f98',
].map((a) => a.toLowerCase());
const RULE_START = '2026-12-07';
const WEEKS_SHOWN = 4;
const SAFE_API = `https://api.safe.global/tx-service/base/api/v1/safes/${TREASURY_SAFE}`;
const REFRESH_S = 3600;
const MAX_PAGES = 10;
const TIMEOUT_MS = 10_000;
// Safe's docs (read 2026-12-11): without a key, 2 requests a second, for exploration; a per-second 429 means
// "retry after one second", and refused requests still count against the quota. Six language pages render at
// once, so without this a cold build got 429s (5 of 6 pages, 2026-12-11).
const REQUEST_GAP_MS = 600;
const RETRY_AFTER_MS = 1_000;
const MAX_RETRIES = 3;
// Failures are not cached, so every page regeneration (each language, up to once a minute) would ask again and
// spend the quota during an outage: after a failed read, Safe is not asked for 15 minutes (review 2026-12-11)
const PAUSE_MS = 15 * 60_000;
const DAY_MS = 86_400_000;
const FRIDAY = 5;
const FINAL_AFTER_MS = 2 * 3_600_000;

export type SafeTransfer = {
	from: string;
	to: string;
	tokenAddress: string | null;
	value: string;
	executionDate: string;
	transactionHash: string;
};

export type Buyback = { tx: string; executedAt: string; usdcSpent: number; frostyBurned: number };
/**
 * A week from `weekStart` to `weekEnd` (ISO times): closed by its buyback, or still running (no buyback), when `weekEnd`
 * is the UTC day its Friday buyback is due, so the row shows that it takes in that Friday's fees (founder 2026-12-17).
 */
export type BuybackWeek = { weekStart: string; weekEnd: string; usdcFees: number; buyback: Buyback | null };
export type FrostyBuybacks = { weeks: BuybackWeek[]; feesThisWeek: number; lastBuyback: Buyback | null };

const same = (a: string | null, b: string) => a !== null && a.toLowerCase() === b.toLowerCase();
const ymd = (date: Date) => date.toISOString().slice(0, 10);
const dayStart = (day: string) => Date.parse(`${day}T00:00:00Z`);

/** A token amount in whole units, exact for the amounts a page shows (BigInt() calls: the build targets ES2017, no 10n). */
function units(raw: bigint, decimals: number): number {
	const one = BigInt(10) ** BigInt(decimals);
	return Number(raw / one) + Number(raw % one) / Number(one);
}

/** USDC fee income in USDC: incoming USDC, leaving out the senders in NOT_FEES. */
export function usdcFeeIncome(incoming: SafeTransfer[]): number {
	const raw = incoming
		.filter((t) => same(t.tokenAddress, USDC) && !NOT_FEES.includes(t.from.toLowerCase()))
		.reduce((sum, t) => sum + BigInt(t.value), BigInt(0));
	return units(raw, 6);
}

/** Each Safe transaction that sent FROSTY to the burn address, with the USDC the Safe spent in it, newest first. */
export function findBuybacks(outgoing: SafeTransfer[]): Buyback[] {
	const fromSafe = outgoing.filter((t) => same(t.from, TREASURY_SAFE));
	const burns = fromSafe.filter((t) => same(t.tokenAddress, SITE.frostyToken) && same(t.to, BURN_ADDRESS));
	const txs = [...new Set(burns.map((t) => t.transactionHash))];
	return txs
		.map((tx) => {
			const legs = fromSafe.filter((t) => t.transactionHash === tx);
			const sum = (pick: (t: SafeTransfer) => boolean) => legs.filter(pick).reduce((s, t) => s + BigInt(t.value), BigInt(0));
			return {
				tx,
				executedAt: burns.find((t) => t.transactionHash === tx)!.executionDate,
				usdcSpent: units(sum((t) => same(t.tokenAddress, USDC)), 6),
				frostyBurned: units(sum((t) => same(t.tokenAddress, SITE.frostyToken) && same(t.to, BURN_ADDRESS)), 18),
			};
		})
		.sort((a, b) => Date.parse(b.executedAt) - Date.parse(a.executedAt));
}

/** Several buybacks for one week add up; the row links the latest. */
function combine(buybacks: Buyback[]): Buyback {
	return {
		...buybacks[0],
		usdcSpent: buybacks.reduce((s, b) => s + b.usdcSpent, 0),
		frostyBurned: buybacks.reduce((s, b) => s + b.frostyBurned, 0),
	};
}

type Week = { start: number; end: number; buyback: Buyback | null };

/**
 * The latest weeks, newest first: each ends at its buyback, the first starts when the rule did (2026-12-07), and the
 * current one runs from the last buyback to now. Buybacks on the same UTC day close one week together (a buy split
 * over two transactions) and the week ends at the latest of them.
 */
export function weeksOf(now: Date, buybacks: Buyback[]): Week[] {
	const sameDay: Buyback[][] = [];
	for (const buyback of buybacks) {
		const group = sameDay.at(-1);
		if (group && group[0].executedAt.slice(0, 10) === buyback.executedAt.slice(0, 10)) group.push(buyback);
		else sameDay.push([buyback]);
	}
	const weeks: Week[] = [];
	let end = now.getTime();
	let buyback: Buyback | null = null;
	for (const group of sameDay) {
		const at = Date.parse(group[0].executedAt);
		weeks.push({ start: at, end, buyback });
		end = at;
		buyback = combine(group);
	}
	weeks.push({ start: dayStart(RULE_START), end, buyback });
	return weeks.slice(0, WEEKS_SHOWN);
}

/** The UTC day (00:00) a running week's buyback is due: the first Friday from today on, after the day the week started. */
export function dueFriday(weekStart: number, now: Date): number {
	let day = Math.max(dayStart(ymd(now)), dayStart(ymd(new Date(weekStart))) + DAY_MS);
	while (new Date(day).getUTCDay() !== FRIDAY) day += DAY_MS;
	return day;
}

/** The UTC days to read: from the day `from` falls on to today. */
export function dayKeys(from: number, now: Date): string[] {
	const days: string[] = [];
	for (let t = dayStart(ymd(new Date(from))); t <= now.getTime(); t += DAY_MS) days.push(ymd(new Date(t)));
	return days;
}

/** A day is kept for good only two hours after it ended, so a transfer Safe indexes late is not lost. */
export function isFinalDay(day: string, now: Date): boolean {
	return dayStart(day) + DAY_MS + FINAL_AFTER_MS <= now.getTime();
}

/** Week rows, newest first, each with the USDC fees received from its start up to (not at) its end. */
export function summarize(now: Date, incomingByDay: Record<string, SafeTransfer[]>, outgoing: SafeTransfer[]): FrostyBuybacks {
	const buybacks = findBuybacks(outgoing);
	const incoming = Object.values(incomingByDay).flat();
	const weeks = weeksOf(now, buybacks).map(({ start, end, buyback }) => ({
		weekStart: new Date(start).toISOString(),
		weekEnd: new Date(buyback ? end : dueFriday(start, now)).toISOString(),
		usdcFees: usdcFeeIncome(
			incoming.filter((t) => {
				const at = Date.parse(t.executionDate);
				return at >= start && at < end;
			}),
		),
		buyback,
	}));
	return { weeks, feesThisWeek: weeks[0].usdcFees, lastBuyback: buybacks[0] ?? null };
}

export function incomingUrl(day: string): string {
	const next = ymd(new Date(dayStart(day) + DAY_MS));
	return `${SAFE_API}/incoming-transfers/?execution_date__gte=${day}T00:00:00Z&execution_date__lt=${next}T00:00:00Z&limit=200`;
}

export function outgoingUrl(since: string): string {
	return `${SAFE_API}/transfers/?_from=${TREASURY_SAFE}&execution_date__gte=${since}T00:00:00Z&limit=200`;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// One Safe request at a time in this server process, REQUEST_GAP_MS apart
let queue: Promise<void> = Promise.resolve();
function paced<T>(send: () => Promise<T>): Promise<T> {
	const turn = queue.then(send);
	queue = turn.then(
		() => sleep(REQUEST_GAP_MS),
		() => sleep(REQUEST_GAP_MS),
	);
	return turn;
}

// Optional key (founder 2026-12-11): Safe's docs say keyless access is for exploration and continuous use takes a
// key (free Builder plan: 50K requests a month, 5 a second), sent as a Bearer token. A read-only API key, server-side
// only; without it the keyless limit applies.
function safeHeaders(): HeadersInit | undefined {
	const key = process.env.SAFE_API_KEY;
	return key ? { Authorization: `Bearer ${key}` } : undefined;
}

async function safeGet(url: string): Promise<Response> {
	for (let retry = 0; ; retry++) {
		const res = await paced(() =>
			fetch(url, { cache: 'no-store', headers: safeHeaders(), signal: AbortSignal.timeout(TIMEOUT_MS) }),
		);
		if (res.status !== 429 || retry === MAX_RETRIES) return res;
		await sleep(RETRY_AFTER_MS);
	}
}

// Pages asking for the same URL at the same time share one request
const inFlight = new Map<string, Promise<SafeTransfer[]>>();
let pausedUntil = 0;

/** Every transfer at `url`, following Safe's `next` pages; throws on any failure or past ten pages. */
export function fetchSafeTransfers(url: string): Promise<SafeTransfer[]> {
	if (Date.now() < pausedUntil) return Promise.reject(new Error('Safe API: paused after a failed read'));
	let request = inFlight.get(url);
	if (!request) {
		request = readAllPages(url)
			.catch((error: unknown) => {
				pausedUntil = Date.now() + PAUSE_MS;
				throw error;
			})
			.finally(() => inFlight.delete(url));
		inFlight.set(url, request);
	}
	return request;
}

async function readAllPages(url: string): Promise<SafeTransfer[]> {
	const all: SafeTransfer[] = [];
	let next: string | null = url;
	for (let pages = 0; next && pages < MAX_PAGES; pages++) {
		const res = await safeGet(next);
		if (!res.ok) throw new Error(`Safe API ${res.status}`);
		const body = (await res.json()) as { next?: string | null; results?: SafeTransfer[] };
		if (!Array.isArray(body.results)) throw new Error('Safe API: no results');
		for (const t of body.results) {
			all.push({ from: t.from, to: t.to, tokenAddress: t.tokenAddress, value: t.value, executionDate: t.executionDate, transactionHash: t.transactionHash });
		}
		next = body.next ?? null;
	}
	if (next) throw new Error('Safe API: too many pages');
	return all;
}

// A throw is not cached, so a failure is retried on the next render instead of being kept
const finalTransfers = unstable_cache(fetchSafeTransfers, ['frosty-safe-transfers-final'], { revalidate: false });
const recentTransfers = unstable_cache(fetchSafeTransfers, ['frosty-safe-transfers-recent'], { revalidate: REFRESH_S });

export async function getFrostyBuybacks(now: Date = new Date()): Promise<FrostyBuybacks | null> {
	try {
		// Every buyback since the rule started: the weeks shown end at them, so they decide which days to read
		const outgoing = await recentTransfers(outgoingUrl(RULE_START));
		const oldest = weeksOf(now, findBuybacks(outgoing)).at(-1)!;
		const incomingByDay: Record<string, SafeTransfer[]> = {};
		for (const day of dayKeys(oldest.start, now)) {
			incomingByDay[day] = await (isFinalDay(day, now) ? finalTransfers : recentTransfers)(incomingUrl(day));
		}
		return summarize(now, incomingByDay, outgoing);
	} catch {
		return null;
	}
}
