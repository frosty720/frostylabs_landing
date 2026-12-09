import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LOCALES, MESSAGES, renderWithMessages } from '../testing/renderWithMessages';
import { HedgeFunds } from './HedgeFunds';
import { TOUR_EMBED_URL, TOUR_POSTER, VideoTour } from './VideoTour';

describe('VideoTour', () => {
	it('shows our own poster and loads nothing from YouTube before the click', () => {
		const { container } = renderWithMessages(<VideoTour />);
		const play = screen.getByRole('button', { name: 'Play the FrostyFi Hedge Funds tour' });
		expect(play.querySelector('img')).toHaveAttribute('src', TOUR_POSTER);
		expect(TOUR_POSTER.startsWith('/')).toBe(true);
		expect(container.querySelector('iframe')).toBeNull();
	});

	it('swaps in the no-cookie YouTube player, playing, on click', () => {
		const { container } = renderWithMessages(<VideoTour />);
		fireEvent.click(screen.getByRole('button', { name: 'Play the FrostyFi Hedge Funds tour' }));
		const player = container.querySelector('iframe');
		expect(player).toHaveAttribute('src', 'https://www.youtube-nocookie.com/embed/2-5dPQPTnMk?autoplay=1&rel=0');
		expect(player).toHaveAttribute('src', TOUR_EMBED_URL);
		expect(player).toHaveAttribute('title', 'FrostyFi Hedge Funds tour');
		expect(player?.getAttribute('allow')).toContain('autoplay');
		expect(screen.queryByRole('button', { name: 'Play the FrostyFi Hedge Funds tour' })).toBeNull();
	});

	it.each(LOCALES)('is part of the Hedge Funds section, labelled in %s', (locale) => {
		renderWithMessages(<HedgeFunds />, locale);
		const { video } = MESSAGES[locale].hedgeFunds;
		expect(screen.getByRole('button', { name: video.play })).toBeInTheDocument();
		expect(screen.getByText(video.caption)).toBeInTheDocument();
	});
});
