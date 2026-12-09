import createMiddleware from 'next-intl/middleware';
import { routing } from '@/i18n/routing';

export default createMiddleware(routing);

export const config = {
	/**
	 * Everything except API routes, Next internals, and files with an extension.
	 * That exclusion is what keeps `/sitemap.xml`, `/robots.txt` and `/og-image-2026-12-09.png`
	 * from being rewritten to `/en/sitemap.xml`.
	 */
	matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
