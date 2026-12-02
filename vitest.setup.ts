import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Default: not reduced-motion, wide viewport. Tests override via mockMatchMedia().
globalThis.matchMedia ??= (query: string) =>
	({ matches: false, media: query, onchange: null, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn() }) as unknown as MediaQueryList;

// jsdom has no IntersectionObserver, and framer-motion's `whileInView` needs one to mount.
// The stub never reports an intersection: tests read the DOM, not the animation state.
class IntersectionObserverStub implements IntersectionObserver {
	readonly root = null;
	readonly rootMargin = '';
	readonly thresholds = [];
	observe = vi.fn();
	unobserve = vi.fn();
	disconnect = vi.fn();
	takeRecords = (): IntersectionObserverEntry[] => [];
}
globalThis.IntersectionObserver ??= IntersectionObserverStub;

export function mockMatchMedia(matches: Record<string, boolean>) {
	globalThis.matchMedia = ((query: string) =>
		({ matches: matches[query] ?? false, media: query, onchange: null, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn() }) as unknown as MediaQueryList) as typeof matchMedia;
}
