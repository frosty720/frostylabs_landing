import { screen, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { SITE } from '@/lib/site';
import { LOCALES, renderWithMessages } from '../testing/renderWithMessages';
import { ScrubHero } from './ScrubHero';

describe('ScrubHero', () => {
	it('names both platforms in one headline and one sentence', () => {
		renderWithMessages(<ScrubHero />);
		expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
			'AI agents and hedge funds, on-chain',
		);
		expect(screen.getByText(/FrostyLabs builds FrostyFi Agents.*FrostyFi Hedge Funds/)).toBeInTheDocument();
	});

	it('shows one card per platform, each with its own clip, poster and link', () => {
		renderWithMessages(<ScrubHero />);
		const cards = screen.getAllByRole('article');
		expect(cards).toHaveLength(2);

		const [agents, funds] = cards;
		expect(within(agents).getByRole('link', { name: /Open FrostyFi Agents/ })).toHaveAttribute(
			'href',
			SITE.appUrl,
		);
		expect(within(funds).getByRole('link', { name: /Open FrostyFi Hedge Funds/ })).toHaveAttribute(
			'href',
			SITE.fundsUrl,
		);

		const agentsClip = agents.querySelector('video');
		const fundsClip = funds.querySelector('video');
		expect(agentsClip).toHaveAttribute('src', '/recordings/hero-arb-run.mp4');
		expect(agentsClip).toHaveAttribute('poster', '/recordings/hero-arb-run.poster.jpg');
		expect(fundsClip).toHaveAttribute('src', '/recordings/hedge-funds-desk.mp4');
		expect(fundsClip).toHaveAttribute('poster', '/recordings/hedge-funds-desk.poster.jpg');
		expect(within(agents).getAllByRole('listitem')).toHaveLength(3);
		expect(within(funds).getAllByRole('listitem')).toHaveLength(3);
	});

	it('points to the token section and does not claim FROSTY is live', () => {
		renderWithMessages(<ScrubHero />);
		const strip = screen.getByRole('link', { name: /See the token/ });
		expect(strip).toHaveAttribute('href', '#frostydao');
		expect(strip).toHaveTextContent('$FROSTY, launching on BaseStonk');
	});

	it.each(LOCALES)('has every text it reads in %s', (locale) => {
		renderWithMessages(<ScrubHero />, locale);
		expect(screen.getAllByRole('article')).toHaveLength(2);
		expect(screen.getAllByRole('listitem')).toHaveLength(6);
	});
});
