'use client';
import { motion, type Variants } from 'framer-motion';
import {
	ArrowUpDown,
	ChartCandlestick,
	Coins,
	FileText,
	ShieldCheck,
	Sprout,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { SITE } from '@/lib/site';
import { VideoTour } from './VideoTour';

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

// FrostyFi Hedge Funds (frostyfi.fund), the second platform on this page (founder
// 2026-12-01). One icon per feature, in the order of `hedgeFunds.features` in the
// message files: stocks, crypto spot, perps, yield vaults, automated hedges, research.
const FEATURES = [ChartCandlestick, Coins, ArrowUpDown, Sprout, ShieldCheck, FileText];

/** Trust facts under the features; the message files hold exactly this many. */
const FACT_COUNT = 3;

const container: Variants = {
	hidden: {},
	visible: { transition: { staggerChildren: 0.08 } },
};

const item: Variants = {
	hidden: { opacity: 0, y: 28 },
	visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE_OUT } },
};

export function HedgeFunds() {
	const t = useTranslations('hedgeFunds');
	return (
		<section id='hedge-funds' className='border-t border-white/5'>
			<div className='mx-auto max-w-6xl px-6 py-28'>
				<motion.div
					variants={container}
					initial='hidden'
					whileInView='visible'
					viewport={{ once: true, margin: '-15%' }}
				>
					<div className='grid grid-cols-1 items-center gap-12 lg:grid-cols-2'>
						<div>
							<motion.span variants={item} className='mono-label block text-[#3c8aff]'>
								{t('eyebrow')}
							</motion.span>
							<motion.h2
								variants={item}
								className='mt-3 text-4xl font-semibold tracking-tight md:text-5xl'
							>
								{t('headline')}{' '}
								<span className='aurora-text'>{t('headlineAccent')}</span>
							</motion.h2>
							<motion.p variants={item} className='mt-4 text-[#b1b7c3]'>
								{t('subhead')}
							</motion.p>
							<motion.div variants={item} className='mt-7 flex flex-wrap items-center gap-4'>
								<a
									href={SITE.fundsUrl}
									target='_blank'
									rel='noopener noreferrer'
									className='inline-flex items-center rounded-lg bg-[#0000ff] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90'
								>
									{t('cta.invest')} →
								</a>
								<a
									href={`${SITE.fundsUrl}/create`}
									target='_blank'
									rel='noopener noreferrer'
									className='inline-flex items-center rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-white/35'
								>
									{t('cta.start')}
								</a>
							</motion.div>
						</div>
						<motion.div
							variants={item}
							className='overflow-hidden rounded-2xl border border-[#3c8aff]/25'
						>
							{/* eslint-disable-next-line @next/next/no-img-element */}
							<img
								src='/screenshots/hedge-funds-buy-ticket.jpg'
								alt={t('imageAlt')}
								width={1280}
								height={630}
								loading='lazy'
								className='block h-auto w-full'
							/>
						</motion.div>
					</div>

					{/* Founder 2026-12-09: the platform tour video, under the intro */}
					<motion.div variants={item} className='mt-16'>
						<VideoTour />
					</motion.div>

					<motion.div
						variants={container}
						className='mt-16 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'
					>
						{FEATURES.map((Icon, index) => (
							<motion.div
								key={index}
								variants={item}
								className='group flex flex-col rounded-2xl border border-white/10 bg-white/[0.02] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-white/25 hover:bg-white/[0.04]'
							>
								<span className='flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#3c8aff]'>
									<Icon className='h-5 w-5' strokeWidth={1.75} />
								</span>
								<h3 className='mt-5 text-lg font-medium text-white'>
									{t(`features.${index}.title`)}
								</h3>
								<p className='mt-1.5 text-sm text-[#b1b7c3]'>
									{t(`features.${index}.body`)}
								</p>
							</motion.div>
						))}
					</motion.div>

					<motion.dl
						variants={item}
						className='mt-5 grid grid-cols-1 gap-x-10 gap-y-4 rounded-2xl border border-[#3c8aff]/20 bg-[#3c8aff]/[0.05] p-6 sm:grid-cols-3 sm:p-7'
					>
						{Array.from({ length: FACT_COUNT }, (_, index) => (
							<div key={index}>
								<dt className='font-medium text-white'>{t(`facts.${index}.title`)}</dt>
								<dd className='mt-1 text-sm text-[#b1b7c3]'>{t(`facts.${index}.body`)}</dd>
							</div>
						))}
					</motion.dl>
				</motion.div>
			</div>
		</section>
	);
}
