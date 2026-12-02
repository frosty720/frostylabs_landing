import { render, type RenderResult } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactElement } from 'react';
import en from '@/messages/en.json';
import es from '@/messages/es.json';
import fr from '@/messages/fr.json';
import ja from '@/messages/ja.json';
import ko from '@/messages/ko.json';
import zh from '@/messages/zh.json';

export const MESSAGES = { en, es, fr, ja, ko, zh };

export type Locale = keyof typeof MESSAGES;

export const LOCALES = Object.keys(MESSAGES) as Locale[];

/**
 * Renders a component with the real message file of one language. A key the component
 * reads that the file lacks throws, so the test fails instead of the page showing a raw
 * key (the site's loader only falls back to English per top-level section).
 */
export function renderWithMessages(ui: ReactElement, locale: Locale = 'en'): RenderResult {
	return render(
		<NextIntlClientProvider
			locale={locale}
			messages={MESSAGES[locale]}
			onError={(error) => {
				throw error;
			}}
		>
			{ui}
		</NextIntlClientProvider>,
	);
}
