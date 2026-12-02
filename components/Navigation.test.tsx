import { screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { SITE } from '@/lib/site';
import { LOCALES, renderWithMessages } from './testing/renderWithMessages';

// next-intl's navigation helpers need the Next.js router, which does not exist in a test.
vi.mock('@/i18n/navigation', () => ({
	Link: ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => (
		<a href={href} className={className}>
			{children}
		</a>
	),
	usePathname: () => '/',
	useRouter: () => ({ replace: vi.fn() }),
}));

import { Navigation } from './Navigation';

function hrefs(name: string): (string | null)[] {
	return screen.getAllByRole('link', { name }).map((link) => link.getAttribute('href'));
}

describe('Navigation', () => {
	it('links to the section of each platform and of the token', () => {
		renderWithMessages(<Navigation />);
		expect(hrefs('FrostyFi Agents')).toEqual(['/#how']);
		expect(hrefs('$FROSTY')).toEqual(['/#frostydao']);
		expect(hrefs('Hedge Funds')).toContain('/#hedge-funds');
	});

	it('has one button per platform, each opening that platform', () => {
		renderWithMessages(<Navigation />);
		expect(hrefs('Agents')).toEqual([SITE.appUrl]);
		expect(hrefs('Hedge Funds')).toContain(SITE.fundsUrl);
		expect(hrefs('Hedge Funds')).toHaveLength(2);
	});

	it.each(LOCALES)('has every text it reads in %s', (locale) => {
		renderWithMessages(<Navigation />, locale);
		expect(hrefs('FrostyFi Agents')).toEqual(['/#how']);
		expect(screen.getByRole('button', { name: /mobile menu/i })).toBeInTheDocument();
	});
});
