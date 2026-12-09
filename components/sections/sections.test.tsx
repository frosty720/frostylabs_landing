import { screen, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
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
		renderWithMessages(<FrostyDao live={null} />);
		expect(screen.getByText('Both platforms · from launch')).toBeInTheDocument();
		expect(screen.getByText('Hedge Funds · after launch')).toBeInTheDocument();
		expect(screen.getByText('Hedge Funds · planned')).toBeInTheDocument();
		expect(
			screen.getByText('A report costs 0.14 USDC, or $0.10 when you pay in FROSTY.'),
		).toBeInTheDocument();
	});

	it('links to the token page and to both platforms', () => {
		renderWithMessages(<FrostyDao live={null} />);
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
		const { container } = renderWithMessages(<FrostyDao live={null} />, locale);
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
	const LIVE = { priceUsd: 0.0000031269708673448608, marketcapUsd: 3126.970867344861, holders: 3, volume24hUsd: 53.370237 };

	it('shows the market numbers from BaseStonk and links the contract to Basescan', () => {
		const { container } = renderWithMessages(<FrostyDao live={LIVE} />);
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

	it('keeps the contract but hides the numbers when BaseStonk gave none', () => {
		const { container } = renderWithMessages(<FrostyDao live={null} />);
		expect(container.querySelector('dl')).toBeNull();
		expect(screen.queryByText('Market cap')).not.toBeInTheDocument();
		expect(screen.getByText(SITE.frostyToken)).toBeInTheDocument();
		expect(screen.getByText(MESSAGES.en.frostyDao.live.noData)).toBeInTheDocument();
	});

	it.each([
		['with', LIVE],
		['without', null],
	])('links to FROSTY on BaseStonk %s market numbers', (_, live) => {
		renderWithMessages(<FrostyDao live={live} />);
		expect(screen.getByRole('link', { name: /Trade on BaseStonk/ })).toHaveAttribute(
			'href',
			'https://basestonk.io/tokens/0x31157e407b20ebf7e05afce5e31512dfa4094222',
		);
		expect(SITE.frostyTrade.toLowerCase()).toContain(SITE.frostyToken.toLowerCase());
	});

	it.each(LOCALES)('labels the live numbers and no longer says FROSTY is launching in %s', (locale) => {
		const { container } = renderWithMessages(<FrostyDao live={LIVE} />, locale);
		const { live, eyebrow } = MESSAGES[locale].frostyDao;
		for (const key of ['price', 'marketCap', 'holders', 'volume24h'] as const) {
			expect(screen.getByText(live[key])).toBeInTheDocument();
		}
		expect(screen.getByRole('link', { name: `${live.trade} →` })).toHaveAttribute('href', SITE.frostyTrade);
		expect(screen.getByText(eyebrow)).toBeInTheDocument();
		expect(container.textContent).not.toMatch(/Launching on|coming at launch/);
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
