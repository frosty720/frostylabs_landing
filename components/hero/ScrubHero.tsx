'use client';
import { motion } from 'framer-motion';
import { useTranslations } from 'next-intl';
import { SITE } from '@/lib/site';

type PlatformKey = 'agents' | 'funds';

interface Platform {
	key: PlatformKey;
	href: string;
	video: string;
	poster: string;
	cardClass: string;
	buttonClass: string;
}

/** Bullet points per platform card; the message files hold exactly this many. */
const POINT_COUNT = 3;

// One card per platform (founder 2026-12-01: the page presents both, under the names
// "FrostyFi Agents" and "FrostyFi Hedge Funds"). The white button is Agents and the
// Base-blue button is Hedge Funds everywhere on the page, so the two stay distinct.
const PLATFORMS: Platform[] = [
	{
		key: 'agents',
		href: SITE.appUrl,
		video: '/recordings/hero-arb-run.mp4',
		poster: '/recordings/hero-arb-run.poster.jpg',
		cardClass: 'border-white/10 bg-white/[0.02]',
		buttonClass: 'bg-white text-[#0a0b0d]',
	},
	{
		key: 'funds',
		href: SITE.fundsUrl,
		video: '/recordings/hedge-funds-desk.mp4',
		poster: '/recordings/hedge-funds-desk.poster.jpg',
		cardClass: 'border-[#3c8aff]/25 bg-[#3c8aff]/[0.04]',
		buttonClass: 'bg-[#0000ff] text-white',
	},
];

/** Shared hero copy: badge, headline and one sentence naming both platforms. */
function HeroCopy() {
	const t = useTranslations('hero');
	return (
		<div className='mx-auto flex max-w-4xl flex-col items-center gap-6 px-6 text-center'>
			<span className='mono-label'>◆ {t('badge')}</span>
			<h1 className='text-balance text-5xl font-semibold tracking-tight sm:text-6xl md:text-7xl'>
				{t.rich('headline', {
					accent: (chunks) => <span className='aurora-text'>{chunks}</span>,
				})}
			</h1>
			<p className='max-w-2xl text-balance text-lg text-white/70'>{t('description')}</p>
		</div>
	);
}

/** A platform's card: a real product clip, what it does, and the link that opens it. */
function PlatformCard({ platform }: { platform: Platform }) {
	const t = useTranslations(`hero.platforms.${platform.key}`);
	return (
		<article
			className={`flex min-w-0 flex-col rounded-[20px] border p-6 sm:p-8 ${platform.cardClass}`}
		>
			<div className='overflow-hidden rounded-xl border border-white/10'>
				<video
					src={platform.video}
					poster={platform.poster}
					autoPlay
					loop
					muted
					playsInline
					aria-label={t('videoLabel')}
					className='block aspect-[1280/630] w-full object-cover object-top'
				/>
			</div>
			<span className='mono-label mt-6 text-[#3c8aff]'>{t('label')}</span>
			<h2 className='mt-4 text-2xl font-semibold tracking-tight sm:text-[28px]'>
				{t('title')}
			</h2>
			<p className='mt-3 text-[#b1b7c3]'>{t('body')}</p>
			<ul className='mt-5 flex flex-col gap-2.5 text-[15px]'>
				{Array.from({ length: POINT_COUNT }, (_, index) => (
					<li key={index} className='flex gap-2.5'>
						<span aria-hidden='true' className='text-[#3c8aff]'>
							◆
						</span>
						<span>{t(`points.${index}`)}</span>
					</li>
				))}
			</ul>
			<div className='mt-auto pt-7'>
				<a
					href={platform.href}
					target='_blank'
					rel='noopener noreferrer'
					className={`inline-flex min-h-[46px] items-center rounded-full px-6 py-3 text-sm font-semibold transition hover:opacity-90 ${platform.buttonClass}`}
				>
					{t('cta')} →
				</a>
			</div>
		</article>
	);
}

/** The line under the cards that points down to the $FROSTY section. */
function TokenStrip() {
	const t = useTranslations('hero.tokenStrip');
	return (
		<a
			href='#frostydao'
			className='mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl border border-[#3c8aff]/30 bg-[#3c8aff]/[0.06] px-6 py-4 transition-colors hover:border-[#3c8aff]/60'
		>
			<span className='flex items-center gap-3'>
				<span aria-hidden='true' className='h-2 w-2 shrink-0 rounded-full bg-[#3c8aff]' />
				<span>
					{t.rich('text', {
						strong: (chunks) => <strong className='font-semibold'>{chunks}</strong>,
					})}
				</span>
			</span>
			<span className='text-sm font-medium text-[#3c8aff]'>{t('link')} ↓</span>
		</a>
	);
}

/**
 * Hero for both platforms: one headline, then a card per platform with a real screen
 * capture of the running product, not a mockup.
 */
export function ScrubHero() {
	return (
		<section className='aurora-bg relative flex flex-col items-center overflow-hidden px-6 pb-24 pt-32'>
			<motion.div
				className='relative z-10'
				initial={{ opacity: 0, y: 24 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.6, ease: 'easeOut' }}
			>
				<HeroCopy />
			</motion.div>

			<motion.div
				id='platforms'
				className='relative z-10 mt-14 w-full max-w-6xl'
				initial={{ opacity: 0, y: 40 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.7, ease: 'easeOut', delay: 0.15 }}
			>
				<div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
					{PLATFORMS.map((platform) => (
						<PlatformCard key={platform.key} platform={platform} />
					))}
				</div>
				<TokenStrip />
			</motion.div>
		</section>
	);
}
