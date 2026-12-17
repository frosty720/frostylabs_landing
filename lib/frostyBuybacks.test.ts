import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	dayKeys,
	dueFriday,
	fetchSafeTransfers,
	findBuybacks,
	getFrostyBuybacks,
	incomingUrl,
	isFinalDay,
	outgoingUrl,
	summarize,
	usdcFeeIncome,
	weeksOf,
	type SafeTransfer,
} from '@/lib/frostyBuybacks';
import { SITE } from '@/lib/site';

vi.mock('next/cache', () => ({ unstable_cache: <T>(fn: T) => fn }));

const SAFE = '0x47b7702a4789912d0dfFDadC07c50395c293fF0A';
const DEAD = '0x000000000000000000000000000000000000dEaD';
const USDC = '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913';

// Real records from Safe's API for the Treasury Safe, 2026-12-11 (incoming-transfers and transfers?_from=Safe)
// The three incoming ones come from yield vault strategies (USDC-ANTc, USDC-SNDKc, USDC-MSTRc)
const ANT_VAULT_USDC_FEE: SafeTransfer = {
	from: '0x4b70afCEba6F257525829d8A9B25198601F12fdB',
	to: SAFE,
	tokenAddress: USDC,
	value: '19064',
	executionDate: '2026-12-11T15:14:28Z',
	transactionHash: '0xfa1ea99a66897e006d20cef4d93a9e16f80593b555ec1f4a4aed823511802d91',
};
const SNDK_VAULT_USDC_FEE: SafeTransfer = {
	from: '0x90508Cb04aa7eD3061B82156BF25745aa892950A',
	to: SAFE,
	tokenAddress: USDC,
	value: '127',
	executionDate: '2026-12-11T14:45:44Z',
	transactionHash: '0x2ce1a55695d7ff742519107d6173f7b347c01b5f8b5df9f95ee978674069b136',
};
const MSTR_VAULT_MSTRC_FEE: SafeTransfer = {
	from: '0x614B13e3a1061cfcB09DEe8d100829479dad0aC1',
	to: SAFE,
	tokenAddress: '0xb2000000000000000000004884b426556b92883d',
	value: '190221',
	executionDate: '2026-12-11T14:40:47Z',
	transactionHash: '0xc81802fbc2e2ddf0f1b3b32de33c5246e8275edb1e8272cd9f6096dc4d3e9fa8',
};
const GMEC_OUT: SafeTransfer = {
	from: SAFE,
	to: '0x96FAB57459251f0621d5d5e934c4902E1dB077F8',
	tokenAddress: '0xb2000000000000000000007790ed6E48e06eD935',
	value: '32917262',
	executionDate: '2026-12-07T13:45:52Z',
	transactionHash: '0x05e2679567231e7d8f8d4a27442959ebe3b5cbce3a338d02108993cee6826507',
};
// Made up: Stockify's reward payout in USDC (it paid only stock tokens up to 2026-12-11)
const STFY_REWARD_USDC: SafeTransfer = { ...ANT_VAULT_USDC_FEE, from: '0x4Ee35c658b8032a7577096B60bd51Ae9909E4f98', value: '9000000', transactionHash: '0x02' };
// Made up: the founder's own USDC into the Safe, and a buyback (no buyback had run yet on 2026-12-11)
const SIGNER_DEPOSIT: SafeTransfer = { ...ANT_VAULT_USDC_FEE, from: '0xaE51f2EfE70e57b994BE8F7f97C4dC824c51802a', value: '50000000', transactionHash: '0x01' };
const BUYBACK_TX = '0xb0';
const BUYBACK_USDC: SafeTransfer = { from: SAFE, to: '0x498581fF718922c3f8e6A244956aF099B2652b2b', tokenAddress: USDC, value: '2200000', executionDate: '2026-12-14T10:00:00Z', transactionHash: BUYBACK_TX };
const BUYBACK_FROSTY_IN: SafeTransfer = { from: '0x498581fF718922c3f8e6A244956aF099B2652b2b', to: SAFE, tokenAddress: SITE.frostyToken, value: '520000000000000000000000', executionDate: '2026-12-14T10:00:00Z', transactionHash: BUYBACK_TX };
const BUYBACK_BURN: SafeTransfer = { from: SAFE, to: DEAD, tokenAddress: SITE.frostyToken, value: '520000000000000000000000', executionDate: '2026-12-14T10:00:00Z', transactionHash: BUYBACK_TX };

/** A made-up buyback in one Safe transaction: USDC out to the pool, FROSTY to the burn address. */
const buybackRun = (tx: string, executionDate: string, usdc: string, frosty: string): SafeTransfer[] => [
	{ ...BUYBACK_USDC, transactionHash: tx, executionDate, value: usdc },
	{ ...BUYBACK_BURN, transactionHash: tx, executionDate, value: frosty },
];
const FOUNDER = '0xaE51f2EfE70e57b994BE8F7f97C4dC824c51802a';

// Real records from Safe's API, 2026-12-17: the first buyback (2026-12-11, $2.23 for half the fees so far) and the
// first USDC fee after it
const FIRST_BUYBACK_TX = '0x8743e25e284638681fde90ebc28c505dba06829d1a1bef82f92a8878fbaea2b9';
const FIRST_BUYBACK_USDC: SafeTransfer = {
	from: SAFE,
	to: '0x498581fF718922c3f8e6A244956aF099B2652b2b',
	tokenAddress: USDC,
	value: '2229763',
	executionDate: '2026-12-11T18:20:21Z',
	transactionHash: FIRST_BUYBACK_TX,
};
const FIRST_BUYBACK_BURN: SafeTransfer = {
	from: SAFE,
	to: DEAD,
	tokenAddress: SITE.frostyToken,
	value: '403242000000000000000000',
	executionDate: '2026-12-11T18:20:21Z',
	transactionHash: FIRST_BUYBACK_TX,
};
const FIRST_BUYBACK = { tx: FIRST_BUYBACK_TX, executedAt: '2026-12-11T18:20:21Z', usdcSpent: 2.229763, frostyBurned: 403_242 };
const FEE_AFTER_FIRST_BUYBACK: SafeTransfer = {
	from: '0x4b70afCEba6F257525829d8A9B25198601F12fdB',
	to: SAFE,
	tokenAddress: USDC,
	value: '7884',
	executionDate: '2026-12-11T19:59:29Z',
	transactionHash: '0xf3803a882d55756fd30a1e9d54c42dae392fa4ab7e5a3542df829da9acdb7262',
};
/** A made-up USDC fee at `executionDate`. */
const feeAt = (executionDate: string, value: string): SafeTransfer => ({ ...ANT_VAULT_USDC_FEE, executionDate, value, transactionHash: `0x${executionDate}` });

const page = (results: SafeTransfer[], next: string | null = null) =>
	new Response(JSON.stringify({ count: results.length, next, previous: null, results }), { status: 200 });

describe('usdcFeeIncome', () => {
	it('sums USDC fees in USDC and leaves out other tokens', () => {
		expect(usdcFeeIncome([ANT_VAULT_USDC_FEE, SNDK_VAULT_USDC_FEE, MSTR_VAULT_MSTRC_FEE])).toBeCloseTo(0.019191, 6);
	});

	it("never counts the founder's own wallets", () => {
		expect(usdcFeeIncome([ANT_VAULT_USDC_FEE, SIGNER_DEPOSIT])).toBeCloseTo(0.019064, 6);
	});

	it("never counts Stockify's holder rewards: STFY is not FrostyFi income (founder 2026-12-10)", () => {
		expect(usdcFeeIncome([ANT_VAULT_USDC_FEE, STFY_REWARD_USDC])).toBeCloseTo(0.019064, 6);
	});

	it('leaves out FROSTY a buyback brings in', () => {
		expect(usdcFeeIncome([BUYBACK_FROSTY_IN])).toBe(0);
	});
});

describe('findBuybacks', () => {
	it('pairs the FROSTY sent to the burn address with the USDC spent in the same transaction', () => {
		expect(findBuybacks([GMEC_OUT, BUYBACK_USDC, BUYBACK_BURN])).toEqual([
			{ tx: BUYBACK_TX, executedAt: '2026-12-14T10:00:00Z', usdcSpent: 2.2, frostyBurned: 520_000 },
		]);
	});

	it('finds nothing in transfers that burn nothing', () => {
		expect(findBuybacks([GMEC_OUT, BUYBACK_USDC])).toEqual([]);
	});

	it('counts only the USDC the Safe spent in the burn transaction itself', () => {
		const payout: SafeTransfer = { ...BUYBACK_USDC, to: FOUNDER, value: '5000000', transactionHash: '0xc1' };
		expect(findBuybacks([payout, BUYBACK_USDC, BUYBACK_BURN])[0].usdcSpent).toBe(2.2);
	});

	it('counts only the FROSTY sent to the burn address', () => {
		const toFounder: SafeTransfer = { ...BUYBACK_BURN, to: FOUNDER, value: '100000000000000000000000' };
		expect(findBuybacks([BUYBACK_USDC, BUYBACK_BURN, toFounder])[0].frostyBurned).toBe(520_000);
		expect(findBuybacks([{ ...toFounder, transactionHash: '0xc2' }])).toEqual([]);
	});

	it('lists the newest buyback first', () => {
		const older = buybackRun('0xd1', '2026-12-14T10:00:00Z', '2200000', '520000000000000000000000');
		const newer = buybackRun('0xd2', '2026-12-21T10:00:00Z', '1000000', '200000000000000000000000');
		expect(findBuybacks([...older, ...newer]).map((b) => b.tx)).toEqual(['0xd2', '0xd1']);
	});
});

describe('dayKeys and isFinalDay', () => {
	it('lists the UTC days from the day a week starts on to today', () => {
		expect(dayKeys(Date.parse('2026-12-11T18:20:21Z'), new Date('2026-12-14T00:30:00Z'))).toEqual([
			'2026-12-11',
			'2026-12-12',
			'2026-12-13',
			'2026-12-14',
		]);
	});

	it('treats a day as final only two hours after it ended, so late indexing is not cached away', () => {
		expect(isFinalDay('2026-12-10', new Date('2026-12-11T01:59:00Z'))).toBe(false);
		expect(isFinalDay('2026-12-10', new Date('2026-12-11T02:00:00Z'))).toBe(true);
		expect(isFinalDay('2026-12-11', new Date('2026-12-11T16:00:00Z'))).toBe(false);
	});
});

describe('summarize', () => {
	it('shows the first week so far with no buyback yet', () => {
		const summary = summarize(new Date('2026-12-11T16:00:00Z'), { '2026-12-11': [ANT_VAULT_USDC_FEE, SIGNER_DEPOSIT] }, [GMEC_OUT]);
		expect(summary.weeks).toEqual([
			{ weekStart: '2026-12-07T00:00:00.000Z', weekEnd: '2026-12-11T00:00:00.000Z', usdcFees: 0.019064, buyback: null },
		]);
		expect(summary.feesThisWeek).toBeCloseTo(0.019064, 6);
		expect(summary.lastBuyback).toBeNull();
	});

	// Founder 2026-12-17: the Friday buyback burned half the fees up to it, so the fees after it belong to this week
	it('ends a week at its buyback and counts the fees after it for the next week', () => {
		const summary = summarize(
			new Date('2026-12-17T12:00:00Z'),
			{ '2026-12-11': [ANT_VAULT_USDC_FEE, FEE_AFTER_FIRST_BUYBACK], '2026-12-15': [feeAt('2026-12-15T09:00:00Z', '3000000')] },
			[GMEC_OUT, FIRST_BUYBACK_USDC, FIRST_BUYBACK_BURN],
		);
		expect(summary.weeks).toEqual([
			{ weekStart: '2026-12-11T18:20:21.000Z', weekEnd: '2026-12-18T00:00:00.000Z', usdcFees: 3.007884, buyback: null },
			{ weekStart: '2026-12-07T00:00:00.000Z', weekEnd: '2026-12-11T18:20:21.000Z', usdcFees: 0.019064, buyback: FIRST_BUYBACK },
		]);
		expect(summary.feesThisWeek).toBeCloseTo(3.007884, 6);
		expect(summary.lastBuyback).toEqual(FIRST_BUYBACK);
	});

	it('counts a fee received in the second of the buyback for the next week', () => {
		const atBuyback = feeAt('2026-12-11T18:20:21Z', '1000000');
		const summary = summarize(new Date('2026-12-12T09:00:00Z'), { '2026-12-11': [atBuyback] }, [FIRST_BUYBACK_USDC, FIRST_BUYBACK_BURN]);
		expect(summary.weeks.map((w) => w.usdcFees)).toEqual([1, 0]);
	});

	it('closes one week with the buybacks of one UTC day, adds them up and links the latest', () => {
		const first = buybackRun('0xe1', '2026-12-18T10:00:00Z', '2200000', '520000000000000000000000');
		const second = buybackRun('0xe2', '2026-12-18T16:00:00Z', '2200000', '520000000000000000000000');
		const between = feeAt('2026-12-18T12:00:00Z', '500000');
		const summary = summarize(new Date('2026-12-19T09:00:00Z'), { '2026-12-18': [between] }, [
			FIRST_BUYBACK_USDC,
			FIRST_BUYBACK_BURN,
			...first,
			...second,
		]);
		expect(summary.weeks).toEqual([
			{ weekStart: '2026-12-18T16:00:00.000Z', weekEnd: '2026-12-25T00:00:00.000Z', usdcFees: 0, buyback: null },
			{
				weekStart: '2026-12-11T18:20:21.000Z',
				weekEnd: '2026-12-18T16:00:00.000Z',
				usdcFees: 0.5,
				buyback: { tx: '0xe2', executedAt: '2026-12-18T16:00:00Z', usdcSpent: 4.4, frostyBurned: 1_040_000 },
			},
			{ weekStart: '2026-12-07T00:00:00.000Z', weekEnd: '2026-12-11T18:20:21.000Z', usdcFees: 0, buyback: FIRST_BUYBACK },
		]);
		expect(summary.lastBuyback?.tx).toBe('0xe2');
	});

	it('keeps the week running past a Friday without a buyback, due the next Friday', () => {
		const summary = summarize(new Date('2026-12-21T09:00:00Z'), {}, [FIRST_BUYBACK_USDC, FIRST_BUYBACK_BURN]);
		expect(summary.weeks.map((w) => [w.weekStart, w.weekEnd, w.buyback?.tx ?? null])).toEqual([
			['2026-12-11T18:20:21.000Z', '2026-12-25T00:00:00.000Z', null],
			['2026-12-07T00:00:00.000Z', '2026-12-11T18:20:21.000Z', FIRST_BUYBACK_TX],
		]);
	});
});

// Founder 2026-12-17: the running week shows the Friday its buyback is due, so it is clear it takes in that Friday's fees
describe('dueFriday', () => {
	const due = (weekStart: string, now: string) => new Date(dueFriday(Date.parse(weekStart), new Date(now))).toISOString().slice(0, 10);

	it('gives the coming Friday during the week', () => {
		expect(due('2026-12-11T18:20:21Z', '2026-12-17T12:00:00Z')).toBe('2026-12-18');
	});

	it('gives today on a Friday before the buyback', () => {
		expect(due('2026-12-11T18:20:21Z', '2026-12-18T20:00:00Z')).toBe('2026-12-18');
	});

	it("gives next week's Friday once a Friday buyback ran", () => {
		expect(due('2026-12-18T21:00:00Z', '2026-12-18T22:00:00Z')).toBe('2026-12-25');
	});

	it('gives the next Friday when a buyback ran after midnight UTC on Saturday', () => {
		expect(due('2026-12-19T00:30:00Z', '2026-12-19T01:00:00Z')).toBe('2026-12-25');
	});
});

describe('weeksOf', () => {
	it('gives the latest four weeks only', () => {
		const fridays = ['2026-12-11', '2026-12-18', '2026-12-25', '2027-01-01', '2027-01-08'];
		const buybacks = findBuybacks(fridays.flatMap((day, i) => buybackRun(`0xa${i}`, `${day}T16:00:00Z`, '1000000', '1000000000000000000')));
		const weeks = weeksOf(new Date('2027-01-09T09:00:00Z'), buybacks);
		expect(weeks.map((w) => new Date(w.start).toISOString().slice(0, 10))).toEqual(['2027-01-08', '2027-01-01', '2026-12-25', '2026-12-18']);
		expect(weeks.map((w) => w.buyback?.tx ?? null)).toEqual([null, '0xa4', '0xa3', '0xa2']);
	});
});

describe('fetching', () => {
	// Requests are spaced and 429s retried on timers: run them on fake time
	// Each test starts an hour after the last, so a pause set by an earlier test has ended
	let clock = Date.parse('2030-01-01T00:00:00Z');
	beforeEach(() => {
		vi.useFakeTimers();
		clock += 3_600_000;
		vi.setSystemTime(clock);
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
		vi.unstubAllEnvs();
	});

	/** Runs every pending timer, then gives the settled promise (a rejection is attached first, never left unhandled). */
	async function settle<T>(promise: Promise<T>): Promise<PromiseSettledResult<T>> {
		const result = Promise.allSettled([promise]).then(([r]) => r);
		await vi.runAllTimersAsync();
		return result;
	}

	it('asks Safe for one UTC day of incoming transfers, 200 at a time', () => {
		expect(incomingUrl('2026-12-11')).toBe(
			`https://api.safe.global/tx-service/base/api/v1/safes/${SAFE}/incoming-transfers/?execution_date__gte=2026-12-11T00:00:00Z&execution_date__lt=2026-12-12T00:00:00Z&limit=200`,
		);
		expect(outgoingUrl('2026-12-07')).toBe(
			`https://api.safe.global/tx-service/base/api/v1/safes/${SAFE}/transfers/?_from=${SAFE}&execution_date__gte=2026-12-07T00:00:00Z&limit=200`,
		);
	});

	it('follows the next page', async () => {
		const fetchMock = vi.fn()
			.mockResolvedValueOnce(page([ANT_VAULT_USDC_FEE], 'https://api.safe.global/next-page'))
			.mockResolvedValueOnce(page([SNDK_VAULT_USDC_FEE]));
		vi.stubGlobal('fetch', fetchMock);
		expect(await settle(fetchSafeTransfers(incomingUrl('2026-12-11')))).toEqual({
			status: 'fulfilled',
			value: [ANT_VAULT_USDC_FEE, SNDK_VAULT_USDC_FEE],
		});
		expect(fetchMock).toHaveBeenLastCalledWith('https://api.safe.global/next-page', expect.anything());
	});

	it('reads up to ten pages', async () => {
		let served = 0;
		vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => {
			served += 1;
			return page([ANT_VAULT_USDC_FEE], served < 10 ? 'https://api.safe.global/again' : null);
		}));
		const result = await settle(fetchSafeTransfers(incomingUrl('2026-12-11')));
		expect(result.status === 'fulfilled' && result.value).toHaveLength(10);
	});

	it('refuses more than ten pages rather than show a partial sum', async () => {
		vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => page([ANT_VAULT_USDC_FEE], 'https://api.safe.global/again')));
		expect((await settle(fetchSafeTransfers(incomingUrl('2026-12-11')))).status).toBe('rejected');
	});

	// Safe's docs: without a key, 2 requests a second; a per-second 429 means "retry after one second"
	it('waits a second and asks again when Safe says too many requests', async () => {
		const fetchMock = vi.fn()
			.mockResolvedValueOnce(new Response('{"error_msg":"Too many requests per second"}', { status: 429 }))
			.mockResolvedValueOnce(page([ANT_VAULT_USDC_FEE]));
		vi.stubGlobal('fetch', fetchMock);
		const started = Date.now();
		expect(await settle(fetchSafeTransfers(incomingUrl('2026-12-10')))).toEqual({ status: 'fulfilled', value: [ANT_VAULT_USDC_FEE] });
		expect(fetchMock).toHaveBeenCalledTimes(2);
		expect(Date.now() - started).toBeGreaterThanOrEqual(1000);
	});

	it('gives up after three retries of too many requests', async () => {
		const fetchMock = vi.fn().mockImplementation(async () => new Response('{}', { status: 429 }));
		vi.stubGlobal('fetch', fetchMock);
		expect((await settle(fetchSafeTransfers(incomingUrl('2026-12-09')))).status).toBe('rejected');
		expect(fetchMock).toHaveBeenCalledTimes(4);
	});

	it('asks Safe nothing for 15 minutes after a failed read', async () => {
		const fetchMock = vi.fn().mockImplementation(async () => new Response('down', { status: 503 }));
		vi.stubGlobal('fetch', fetchMock);
		expect((await settle(fetchSafeTransfers(incomingUrl('2026-12-11')))).status).toBe('rejected');
		expect((await settle(fetchSafeTransfers(incomingUrl('2026-12-10')))).status).toBe('rejected');
		expect(fetchMock).toHaveBeenCalledTimes(1);
		vi.setSystemTime(Date.now() + 15 * 60_000);
		fetchMock.mockImplementation(async () => page([ANT_VAULT_USDC_FEE]));
		expect(await settle(fetchSafeTransfers(incomingUrl('2026-12-10')))).toEqual({ status: 'fulfilled', value: [ANT_VAULT_USDC_FEE] });
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	// Safe's docs: keyless access is for exploration; continuous use takes a key (free Builder plan) as a Bearer token
	it('sends the Safe API key when one is set', async () => {
		vi.stubEnv('SAFE_API_KEY', 'test-key');
		const fetchMock = vi.fn().mockImplementation(async () => page([]));
		vi.stubGlobal('fetch', fetchMock);
		await settle(fetchSafeTransfers(incomingUrl('2026-12-07')));
		expect(new Headers(fetchMock.mock.calls[0][1].headers).get('authorization')).toBe('Bearer test-key');
	});

	it('sends no key when none is set', async () => {
		vi.stubEnv('SAFE_API_KEY', '');
		const fetchMock = vi.fn().mockImplementation(async () => page([]));
		vi.stubGlobal('fetch', fetchMock);
		await settle(fetchSafeTransfers(incomingUrl('2026-12-06')));
		expect(new Headers(fetchMock.mock.calls[0][1].headers).has('authorization')).toBe(false);
	});

	it('sends one request when several pages ask for the same day at once', async () => {
		const fetchMock = vi.fn().mockImplementation(async () => page([ANT_VAULT_USDC_FEE]));
		vi.stubGlobal('fetch', fetchMock);
		const both = Promise.all([fetchSafeTransfers(incomingUrl('2026-12-08')), fetchSafeTransfers(incomingUrl('2026-12-08'))]);
		expect(await settle(both)).toEqual({ status: 'fulfilled', value: [[ANT_VAULT_USDC_FEE], [ANT_VAULT_USDC_FEE]] });
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it('builds the summary from every day and the outgoing list, one request at a time and spaced', async () => {
		const sentAt: number[] = [];
		const fetchMock = vi.fn().mockImplementation(async (url: string) => {
			sentAt.push(Date.now());
			return url.includes('2026-12-11T00:00:00Z&execution_date__lt') ? page([ANT_VAULT_USDC_FEE]) : page([]);
		});
		vi.stubGlobal('fetch', fetchMock);
		const result = await settle(getFrostyBuybacks(new Date('2026-12-11T16:00:00Z')));
		expect(result.status === 'fulfilled' && result.value?.feesThisWeek).toBeCloseTo(0.019064, 6);
		expect(fetchMock).toHaveBeenCalledTimes(6);
		for (let i = 1; i < sentAt.length; i++) expect(sentAt[i] - sentAt[i - 1]).toBeGreaterThanOrEqual(600);
	});

	it('reads the days from the start of the oldest week shown, after the buybacks', async () => {
		const fridays = ['2026-12-11', '2026-12-18', '2026-12-25', '2027-01-01', '2027-01-08'];
		const outgoing = fridays.flatMap((day, i) => buybackRun(`0xa${i}`, `${day}T16:00:00Z`, '1000000', '1000000000000000000'));
		const fetchMock = vi.fn().mockImplementation(async (url: string) => page(url.includes('/transfers/?_from=') ? outgoing : []));
		vi.stubGlobal('fetch', fetchMock);
		await settle(getFrostyBuybacks(new Date('2027-01-09T09:00:00Z')));
		const urls = fetchMock.mock.calls.map(([url]) => url);
		expect(urls[0]).toBe(outgoingUrl('2026-12-07'));
		expect(urls[1]).toBe(incomingUrl('2026-12-18'));
		expect(urls.at(-1)).toBe(incomingUrl('2027-01-09'));
		expect(urls).toHaveLength(1 + 23);
	});

	it.each([
		['an error status', async () => new Response('down', { status: 503 })],
		['a body without results', async () => new Response(JSON.stringify({ detail: 'nope' }), { status: 200 })],
		['a failed request', async () => { throw new TypeError('fetch failed'); }],
	])('gives null on %s', async (_, impl) => {
		vi.stubGlobal('fetch', vi.fn().mockImplementation(impl));
		expect(await settle(getFrostyBuybacks(new Date('2026-12-11T16:00:00Z')))).toEqual({ status: 'fulfilled', value: null });
	});
});
