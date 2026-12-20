import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	FROSTY_FACTS_URL,
	FROSTY_LIVE_REVALIDATE_S,
	FROSTY_LIVE_URL,
	getFrostyLive,
	parseFrostyLive,
	parseHolderPayouts,
} from '@/lib/frostyLive';
import { SITE } from '@/lib/site';

// Trimmed from BaseStonk's real answer for FROSTY on 2026-12-09 (GET FROSTY_LIVE_URL), launch day
const RESPONSE = {
	token: {
		chain: 'base',
		address: '0x31157e407b20ebf7e05afce5e31512dfa4094222',
		name: 'FrostyFi',
		symbol: 'FROSTY',
		pairToken: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913',
		marketcapUsd: 3126.970867344861,
		liquidityUsd: 3032.181551,
		volume24hUsd: 53.370237,
		change24hPct: 0,
		priceUsd: 3.1269708673448608e-6,
		holders: 3,
	},
};

const withToken = (changes: Record<string, unknown>) => ({ token: { ...RESPONSE.token, ...changes } });

// Trimmed from BaseStonk's real facts snapshot for FROSTY, asOf 2026-12-20T00:16:27Z (GET FROSTY_FACTS_URL)
const FACTS = {
	chain: 'base',
	address: '0x31157e407b20ebf7e05afce5e31512dfa4094222',
	symbol: 'FROSTY',
	asOf: '2026-12-20T00:16:27.640Z',
	source: 'BaseStonk index: the token record and its on-chain dividend deliveries (Delivered events), priced at today\'s rates',
	paidToHolders: { usd: 207.64799573226608, wallets: 75 },
	yesterday: { day: '2026-12-19', paid: { usd: 2.977363226618368, wallets: 21 }, basket: null },
};

const withPaid = (changes: Record<string, unknown>) => ({ ...FACTS, paidToHolders: { ...FACTS.paidToHolders, ...changes } });

/** A fetch that answers each BaseStonk URL with its own fresh Response, as the real one does. */
function routedFetch(answers: Record<string, () => Promise<Response>>) {
	return vi.fn((url: string) => answers[url]());
}

const json = (body: unknown, status = 200) => () => Promise.resolve(new Response(JSON.stringify(body), { status }));

describe('parseFrostyLive', () => {
	it('reads the four numbers the landing page shows', () => {
		expect(parseFrostyLive(RESPONSE)).toEqual({
			priceUsd: 3.1269708673448608e-6,
			marketcapUsd: 3126.970867344861,
			holders: 3,
			volume24hUsd: 53.370237,
			burnedFrosty: null,
			paidToHolders: null,
		});
	});

	it('reads the USDC paid to holders from the facts snapshot', () => {
		expect(parseFrostyLive(RESPONSE, FACTS)?.paidToHolders).toEqual({ usd: 207.64799573226608, wallets: 75 });
	});

	it.each([
		['no snapshot', null],
		['a snapshot for another token', { ...FACTS, address: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913' }],
		['no payout record', { ...FACTS, paidToHolders: undefined }],
		['a payout sent as text', withPaid({ usd: '207.65' })],
		['a negative payout', withPaid({ usd: -1 })],
		['a fractional wallet count', withPaid({ wallets: 7.5 })],
		['a missing wallet count', withPaid({ wallets: undefined })],
	])('keeps the live row without holder payouts for %s', (_, facts) => {
		const live = parseFrostyLive(RESPONSE, facts);
		expect(live).not.toBeNull();
		expect(live?.priceUsd).toBe(RESPONSE.token.priceUsd);
		expect(live?.paidToHolders).toBeNull();
		expect(parseHolderPayouts(facts)).toBeNull();
	});

	// BaseStonk's `burnedTotal` on 2026-12-11 (wei), equal to FROSTY balanceOf(0x…dEaD) on chain
	it('reads the burned total in whole FROSTY', () => {
		const live = parseFrostyLive(withToken({ burnedTotal: '12941344251682746213182458' }));
		expect(live?.burnedFrosty).toBeCloseTo(12_941_344.25, 2);
	});

	it.each([undefined, 'abc', '-5', 12.5, ''])('keeps the live row when the burned total is %s', (burnedTotal) => {
		const live = parseFrostyLive(withToken({ burnedTotal }));
		expect(live).not.toBeNull();
		expect(live?.burnedFrosty).toBeNull();
	});

	it('refuses a record for another token', () => {
		expect(parseFrostyLive(withToken({ address: '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913' }))).toBeNull();
	});

	it.each([
		['a missing price', { priceUsd: undefined }],
		['a price sent as text', { priceUsd: '0.000003' }],
		['a negative market cap', { marketcapUsd: -1 }],
		['an infinite volume', { volume24hUsd: Infinity }],
		['a fractional holder count', { holders: 2.5 }],
		['a missing address', { address: undefined }],
	])('refuses %s', (_, changes) => {
		expect(parseFrostyLive(withToken(changes))).toBeNull();
	});

	it.each([null, undefined, 'error', {}, { token: null }])('refuses a body without a token record: %s', (body) => {
		expect(parseFrostyLive(body)).toBeNull();
	});
});

describe('getFrostyLive', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('asks BaseStonk for FROSTY and its facts and lets Next cache both answers for a minute', async () => {
		const fetchMock = routedFetch({ [FROSTY_LIVE_URL]: json(RESPONSE), [FROSTY_FACTS_URL]: json(FACTS) });
		vi.stubGlobal('fetch', fetchMock);
		const live = await getFrostyLive();
		expect(live).toEqual(parseFrostyLive(RESPONSE, FACTS));
		expect(live?.paidToHolders).toEqual({ usd: 207.64799573226608, wallets: 75 });
		expect(FROSTY_LIVE_URL).toBe(`https://api.basestonk.io/api/v1/launchpad/tokens/${SITE.frostyToken}`);
		expect(FROSTY_FACTS_URL).toBe(`https://api.basestonk.io/api/v1/launchpad/tokens/${SITE.frostyToken}/facts`);
		expect(fetchMock).toHaveBeenCalledTimes(2);
		for (const url of [FROSTY_LIVE_URL, FROSTY_FACTS_URL]) {
			expect(fetchMock).toHaveBeenCalledWith(
				url,
				expect.objectContaining({ next: { revalidate: FROSTY_LIVE_REVALIDATE_S }, signal: expect.any(AbortSignal) }),
			);
		}
		expect(FROSTY_LIVE_REVALIDATE_S).toBe(60);
	});

	it('keeps the market numbers when only the facts request fails', async () => {
		vi.stubGlobal(
			'fetch',
			routedFetch({ [FROSTY_LIVE_URL]: json(RESPONSE), [FROSTY_FACTS_URL]: json('busy', 429) }),
		);
		const live = await getFrostyLive();
		expect(live?.marketcapUsd).toBe(RESPONSE.token.marketcapUsd);
		expect(live?.paidToHolders).toBeNull();
	});

	it('gives null when only the token request fails, even with facts', async () => {
		vi.stubGlobal(
			'fetch',
			routedFetch({
				[FROSTY_LIVE_URL]: () => Promise.reject(new DOMException('timed out', 'TimeoutError')),
				[FROSTY_FACTS_URL]: json(FACTS),
			}),
		);
		await expect(getFrostyLive()).resolves.toBeNull();
	});

	it('gives null when BaseStonk answers with an error status', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('busy', { status: 429 })));
		await expect(getFrostyLive()).resolves.toBeNull();
	});

	it('gives null when the request fails or times out', async () => {
		vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('timed out', 'TimeoutError')));
		await expect(getFrostyLive()).resolves.toBeNull();
	});

	it('gives null when the body is not JSON', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>', { status: 200 })));
		await expect(getFrostyLive()).resolves.toBeNull();
	});
});
