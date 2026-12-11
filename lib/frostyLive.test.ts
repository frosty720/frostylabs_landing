import { afterEach, describe, expect, it, vi } from 'vitest';
import { FROSTY_LIVE_REVALIDATE_S, FROSTY_LIVE_URL, getFrostyLive, parseFrostyLive } from '@/lib/frostyLive';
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

describe('parseFrostyLive', () => {
	it('reads the four numbers the landing page shows', () => {
		expect(parseFrostyLive(RESPONSE)).toEqual({
			priceUsd: 3.1269708673448608e-6,
			marketcapUsd: 3126.970867344861,
			holders: 3,
			volume24hUsd: 53.370237,
			burnedFrosty: null,
		});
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

	it('asks BaseStonk for FROSTY and lets Next cache the answer for a minute', async () => {
		const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(RESPONSE), { status: 200 }));
		vi.stubGlobal('fetch', fetchMock);
		await expect(getFrostyLive()).resolves.toEqual(parseFrostyLive(RESPONSE));
		expect(FROSTY_LIVE_URL).toBe(`https://api.basestonk.io/api/v1/launchpad/tokens/${SITE.frostyToken}`);
		expect(fetchMock).toHaveBeenCalledWith(
			FROSTY_LIVE_URL,
			expect.objectContaining({ next: { revalidate: FROSTY_LIVE_REVALIDATE_S }, signal: expect.any(AbortSignal) }),
		);
		expect(FROSTY_LIVE_REVALIDATE_S).toBe(60);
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
