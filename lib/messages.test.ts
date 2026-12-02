import { describe, it, expect } from 'vitest';
import en from '@/messages/en.json';
import es from '@/messages/es.json';
import fr from '@/messages/fr.json';
import ja from '@/messages/ja.json';
import ko from '@/messages/ko.json';
import zh from '@/messages/zh.json';

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

const TRANSLATIONS: Record<string, Json> = { es, fr, ja, ko, zh };

/** Every path in a message file, with list positions, so a missing list entry shows up. */
function paths(node: Json, prefix = ''): string[] {
	if (Array.isArray(node)) {
		return node.flatMap((child, index) => paths(child, `${prefix}[${index}]`));
	}
	if (node !== null && typeof node === 'object') {
		return Object.entries(node).flatMap(([key, child]) =>
			paths(child, prefix ? `${prefix}.${key}` : key),
		);
	}
	return [prefix];
}

function tags(text: string): string[] {
	return [...text.matchAll(/<\/?[a-zA-Z]+>/g)].map((match) => match[0]).sort();
}

function read(node: Json, path: string): Json {
	return path
		.split(/[.[\]]+/)
		.filter(Boolean)
		.reduce<Json>((current, key) => (current as Record<string, Json>)[key], node);
}

// The sections this page's two-platform layout reads. Other sections of the message
// files have older gaps between languages that are not this test's subject.
const SECTIONS = ['nav', 'hero', 'hedgeFunds', 'frostyDao', 'roadmapSection'];

describe('message files', () => {
	describe.each(Object.keys(TRANSLATIONS))('%s', (locale) => {
		it.each(SECTIONS)('has the same entries as English in %s', (section) => {
			const english = (en as Record<string, Json>)[section];
			const translated = (TRANSLATIONS[locale] as Record<string, Json>)[section];
			expect(paths(translated).sort()).toEqual(paths(english).sort());
		});

		it.each(SECTIONS)('keeps the formatting tags of English in %s', (section) => {
			const english = (en as Record<string, Json>)[section];
			const translated = (TRANSLATIONS[locale] as Record<string, Json>)[section];
			for (const path of paths(english)) {
				const source = read(english, path);
				if (typeof source !== 'string' || tags(source).length === 0) continue;
				expect(tags(read(translated, path) as string), `${section}.${path}`).toEqual(
					tags(source),
				);
			}
		});
	});
});
