import { screen, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import type { FrostyBuybacks } from '@/lib/frostyBuybacks';
import { SITE } from '@/lib/site';
import { LOCALES, MESSAGES, renderWithMessages } from '../testing/renderWithMessages';
import { FrostyDao } from './FrostyDao';
import { HedgeFunds } from './HedgeFunds';
import { Roadmap } from './Roadmap';

describe('HedgeFunds', () => {
	it('links to the funds platform to invest and to its create page to start a fund', () => {
		renderWithMessages(<HedgeFunds />);
		expect(screen.getByRole('link', { name: /Invest in a fund/ })).toHaveAttribute(
			'href',
			'https://frostyfi.fund',
		);
		expect(screen.getByRole('link', { name: 'Start your own fund' })).toHaveAttribute(
			'href',
			'https://frostyfi.fund/create',
		);
	});

	it.each(LOCALES)('shows all six features and three facts in %s', (locale) => {
		renderWithMessages(<HedgeFunds />, locale);
		const { features, facts } = MESSAGES[locale].hedgeFunds;
		expect(features).toHaveLength(6);
		expect(facts).toHaveLength(3);
		for (const feature of features) {
			expect(screen.getByRole('heading', { level: 3, name: feature.title })).toBeInTheDocument();
			expect(screen.getByText(feature.body)).toBeInTheDocument();
		}
		for (const fact of facts) {
			expect(screen.getByText(fact.title)).toBeInTheDocument();
			expect(screen.getByText(fact.body)).toBeInTheDocument();
		}
	});
});

describe('FrostyDao', () => {
	it('lists where FROSTY is used, tagged by platform and timing', () => {
		renderWithMessages(<FrostyDao live={null} buybacks={null} />);
		expect(screen.getByText('Both platforms · from launch')).toBeInTheDocument();
		expect(screen.getByText('Hedge Funds · after launch')).toBeInTheDocument();
		expect(screen.getByText('Hedge Funds · planned')).toBeInTheDocument();
		expect(
			screen.getByText('A report costs 0.14 USDC, or $0.10 when you pay in FROSTY.'),
		).toBeInTheDocument();
	});

	it('links to the token page and to both platforms', () => {
		renderWithMessages(<FrostyDao live={null} buybacks={null} />);
		expect(screen.getByRole('link', { name: /Read the \$FROSTY page/ })).toHaveAttribute(
			'href',
			SITE.tokenDocs,
		);
		expect(screen.getByRole('link', { name: 'Open FrostyFi Agents' })).toHaveAttribute(
			'href',
			SITE.appUrl,
		);
		expect(screen.getByRole('link', { name: 'Open FrostyFi Hedge Funds' })).toHaveAttribute(
			'href',
			SITE.fundsUrl,
		);
	});

	it.each(LOCALES)('shows every use and every holder pillar in %s', (locale) => {
		const { container } = renderWithMessages(<FrostyDao live={null} buybacks={null} />, locale);
		const { uses, pillars } = MESSAGES[locale].frostyDao;
		expect(uses).toHaveLength(3);
		expect(pillars).toHaveLength(3);
		for (const entry of [...uses, ...pillars]) {
			expect(screen.getByRole('heading', { level: 4, name: entry.title })).toBeInTheDocument();
			expect(screen.getByText(entry.body)).toBeInTheDocument();
		}
		// The old names for the two platforms must not come back in any language.
		expect(container.textContent).not.toMatch(/FrostyFunds|FrostyFi App/);
	});

	// BaseStonk's numbers for FROSTY on 2026-12-09, launch day
	const LIVE = { priceUsd: 0.0000031269708673448608, marketcapUsd: 3126.970867344861, holders: 3, volume24hUsd: 53.370237, burnedFrosty: null, paidToHolders: null };
	// BaseStonk's facts snapshot for FROSTY, 2026-12-20 00:16 UTC
	const PAID = { ...LIVE, paidToHolders: { usd: 207.64799573226608, wallets: 75 } };

	const liveStats = (container: HTMLElement) =>
		within(container.querySelector('dl') as HTMLElement)
			.getAllByRole('term')
			.map((term) => [term.textContent, term.nextElementSibling?.textContent]);

	it('shows the market numbers from BaseStonk and links the contract to Basescan', () => {
		const { container } = renderWithMessages(<FrostyDao live={LIVE} buybacks={null} />);
		const stats = container.querySelector('dl') as HTMLElement;
		const shown = within(stats)
			.getAllByRole('term')
			.map((term) => [term.textContent, term.nextElementSibling?.textContent]);
		expect(shown).toEqual([
			['Price', '$0.00000313'],
			['Market cap', '$3.1K'],
			['Holders', '3'],
			['24h volume', '$53.4'],
		]);
		expect(screen.getByRole('link', { name: 'FROSTY contract on Basescan' })).toHaveAttribute(
			'href',
			`https://basescan.org/token/${SITE.frostyToken}`,
		);
		expect(screen.getByText(MESSAGES.en.frostyDao.live.source)).toBeInTheDocument();
		expect(screen.queryByText(MESSAGES.en.frostyDao.live.noData)).not.toBeInTheDocument();
	});

	it('adds the USDC paid to holders and how many wallets got it', () => {
		const { container } = renderWithMessages(<FrostyDao live={PAID} buybacks={null} />);
		expect(liveStats(container)).toEqual([
			['Price', '$0.00000313'],
			['Market cap', '$3.1K'],
			['Holders', '3'],
			['24h volume', '$53.4'],
			['Paid to holders', '$207.65USDC to 75 wallets'],
		]);
	});

	it('says wallet, not wallets, when one wallet was paid', () => {
		renderWithMessages(<FrostyDao live={{ ...LIVE, paidToHolders: { usd: 0.5, wallets: 1 } }} buybacks={null} />);
		expect(screen.getByText('USDC to 1 wallet')).toBeInTheDocument();
	});

	it('leaves the holder payouts out when BaseStonk gave none', () => {
		const { container } = renderWithMessages(<FrostyDao live={LIVE} buybacks={null} />);
		expect(liveStats(container)).toHaveLength(4);
		expect(screen.queryByText('Paid to holders')).not.toBeInTheDocument();
	});

	it.each(LOCALES)('labels the holder payouts in %s', (locale) => {
		const { container } = renderWithMessages(<FrostyDao live={PAID} buybacks={null} />, locale);
		const [label, value] = liveStats(container)[4];
		expect(label).toBe(MESSAGES[locale].frostyDao.live.paidToHolders);
		expect(value).toMatch(/207[.,]65/);
		expect(value).toMatch(/USDC/);
		expect(value).toMatch(/75/);
	});

	// BaseStonk's minHoldingTokens for FROSTY: 10,000 (checked 2026-12-10 and 2026-12-20)
	it.each(LOCALES)('says holders need at least 10,000 FROSTY for USDC rewards in %s', (locale) => {
		renderWithMessages(<FrostyDao live={null} buybacks={null} />, locale);
		const body = MESSAGES[locale].frostyDao.pillars[1].body;
		expect(body).toMatch(/10[, ]000 FROSTY/);
		expect(screen.getByText(body)).toBeInTheDocument();
	});

	it('keeps the contract but hides the numbers when BaseStonk gave none', () => {
		const { container } = renderWithMessages(<FrostyDao live={null} buybacks={null} />);
		expect(container.querySelector('dl')).toBeNull();
		expect(screen.queryByText('Market cap')).not.toBeInTheDocument();
		expect(screen.getByText(SITE.frostyToken)).toBeInTheDocument();
		expect(screen.getByText(MESSAGES.en.frostyDao.live.noData)).toBeInTheDocument();
	});

	it.each([
		['with', LIVE],
		['without', null],
	])('links to FROSTY on BaseStonk %s market numbers', (_, live) => {
		renderWithMessages(<FrostyDao live={live} buybacks={null} />);
		expect(screen.getByRole('link', { name: /Trade on BaseStonk/ })).toHaveAttribute(
			'href',
			'https://basestonk.io/tokens/0x31157e407b20ebf7e05afce5e31512dfa4094222',
		);
		expect(SITE.frostyTrade.toLowerCase()).toContain(SITE.frostyToken.toLowerCase());
	});

	it.each(LOCALES)('labels the live numbers and no longer says FROSTY is launching in %s', (locale) => {
		const { container } = renderWithMessages(<FrostyDao live={LIVE} buybacks={null} />, locale);
		const { live, eyebrow } = MESSAGES[locale].frostyDao;
		for (const key of ['price', 'marketCap', 'holders', 'volume24h'] as const) {
			expect(screen.getByText(live[key])).toBeInTheDocument();
		}
		expect(screen.getByRole('link', { name: `${live.trade} →` })).toHaveAttribute('href', SITE.frostyTrade);
		expect(screen.getByText(eyebrow)).toBeInTheDocument();
		expect(container.textContent).not.toMatch(/Launching on|coming at launch/);
	});

	// Burned total from BaseStonk on 2026-12-11; this week's fees and the buyback here are made up.
	const BUYBACK = { tx: `0x${'b0'.repeat(32)}`, executedAt: '2026-12-14T10:00:00Z', usdcSpent: 2.2, frostyBurned: 520_000 };
	const BUYBACKS: FrostyBuybacks = {
		weeks: [
			{ weekStart: '2026-12-14T10:00:00.000Z', weekEnd: '2026-12-18T00:00:00.000Z', usdcFees: 1.5, buyback: null },
			{ weekStart: '2026-12-07T00:00:00.000Z', weekEnd: '2026-12-14T10:00:00.000Z', usdcFees: 4.41, buyback: BUYBACK },
		],
		feesThisWeek: 1.5,
		lastBuyback: BUYBACK,
	};
	const BURNED = { ...LIVE, burnedFrosty: 12_941_344.25 };
	const buybackCard = () => screen.getByRole('region', { name: 'Buybacks and burns' });
	const statsOf = (card: HTMLElement) =>
		within(card)
			.queryAllByRole('term')
			.map((term) => [term.textContent, term.nextElementSibling?.textContent]);

	it('shows the FROSTY burned, this week\'s USDC fees and the last buyback with its transaction', () => {
		renderWithMessages(<FrostyDao live={BURNED} buybacks={BUYBACKS} />);
		expect(statsOf(buybackCard())).toEqual([
			['Total FROSTY burned', '12.94M1.29% of supply'],
			['USDC fees this week', '$1.50$0.75 (50%) goes to buy and burn'],
			['Last buyback', '$2.20 → 520K FROSTY · Dec 14'],
		]);
		expect(within(buybackCard()).getByRole('link', { name: 'Buyback transaction on Basescan' })).toHaveAttribute(
			'href',
			`https://basescan.org/tx/${BUYBACK.tx}`,
		);
		expect(within(buybackCard()).getByText(MESSAGES.en.frostyDao.buybacks.note)).toBeInTheDocument();
	});

	it('lists each week from its start to its buyback with its fees and what the buyback bought', () => {
		renderWithMessages(<FrostyDao live={BURNED} buybacks={BUYBACKS} />);
		const rows = within(buybackCard())
			.getAllByRole('row')
			.map((row) => within(row).queryAllByRole('cell').map((cell) => cell.textContent));
		// ICU puts thin spaces around the dash of a date range
		expect(rows.filter((cells) => cells.length > 0)).toEqual([
			['Dec 14\u2009–\u200918', '$1.50', 'In progress'],
			['Dec 7\u2009–\u200914', '$4.41', '$2.20 → 520K FROSTY'],
		]);
	});

	it('says none yet before the first buyback', () => {
		renderWithMessages(<FrostyDao live={BURNED} buybacks={{ ...BUYBACKS, lastBuyback: null }} />);
		expect(statsOf(buybackCard())).toContainEqual(['Last buyback', 'None yet']);
		expect(within(buybackCard()).queryByRole('link')).toBeNull();
	});

	it('keeps the burned total but hides fees and buybacks when the Safe record is unavailable', () => {
		renderWithMessages(<FrostyDao live={BURNED} buybacks={null} />);
		expect(statsOf(buybackCard())).toEqual([['Total FROSTY burned', '12.94M1.29% of supply']]);
		expect(within(buybackCard()).queryByRole('table')).toBeNull();
		expect(within(buybackCard()).getByText(MESSAGES.en.frostyDao.buybacks.noData)).toBeInTheDocument();
	});

	it('shows no numbers at all when neither source answered', () => {
		renderWithMessages(<FrostyDao live={null} buybacks={null} />);
		expect(statsOf(buybackCard())).toEqual([]);
		expect(within(buybackCard()).queryByRole('table')).toBeNull();
		expect(within(buybackCard()).getByText(MESSAGES.en.frostyDao.buybacks.noData)).toBeInTheDocument();
	});

	// Founder 2026-12-11: say next to the fees that half of them buys FROSTY and burns it
	it.each(LOCALES)("says in %s what half of this week's fees goes to", (locale) => {
		renderWithMessages(<FrostyDao live={BURNED} buybacks={BUYBACKS} />, locale);
		const { buybacks } = MESSAGES[locale].frostyDao;
		const card = screen.getByRole('region', { name: buybacks.title });
		const pattern = buybacks.toBuyback.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('\\{usdc\\}', '.*0[.,]75.*');
		expect(within(card).getByText(new RegExp(`^${pattern}$`))).toBeInTheDocument();
	});

	it.each(LOCALES)('labels the buyback block in %s', (locale) => {
		renderWithMessages(<FrostyDao live={BURNED} buybacks={BUYBACKS} />, locale);
		const { buybacks } = MESSAGES[locale].frostyDao;
		const card = screen.getByRole('region', { name: buybacks.title });
		for (const key of ['burned', 'feesThisWeek', 'lastBuyback', 'colWeek', 'colFees', 'colBought', 'thisWeek', 'note', 'source'] as const) {
			expect(within(card).getByText(buybacks[key])).toBeInTheDocument();
		}
	});
});

describe('Roadmap', () => {
	it.each(LOCALES)('shows every roadmap line of the message file in %s', (locale) => {
		const { container } = renderWithMessages(<Roadmap />, locale);
		const lists = container.querySelectorAll('ul');
		const { phases } = MESSAGES[locale].roadmapSection;
		expect(lists).toHaveLength(phases.length);
		phases.forEach((phase, index) => {
			const shown = within(lists[index] as HTMLElement)
				.getAllByRole('listitem')
				.map((line) => line.textContent);
			expect(shown).toEqual(phase.items);
		});
	});

	it('carries the hedge funds platform as shipped and no line of the retired $FROST design', () => {
		const { container } = renderWithMessages(<Roadmap />);
		expect(
			screen.getByText(
				'FrostyFi Hedge Funds: tokenized funds, yield vaults, automated hedges and research',
			),
		).toBeInTheDocument();
		expect(container.textContent).not.toMatch(/\$FROST\b(?!Y)/);
		expect(container.textContent).not.toMatch(/earned by paying customers/);
	});
});
