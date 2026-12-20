'use client';
import { motion, type Variants } from 'framer-motion';
import { Coins, Droplets, HandCoins } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import type { Buyback, BuybackWeek, FrostyBuybacks } from '@/lib/frostyBuybacks';
import type { FrostyLive } from '@/lib/frostyLive';
import { SITE } from '@/lib/site';

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

// The FROSTY token on BaseStonk (founder 2026-11-15): fixed supply; the PERMA lock, bonds,
// POL and voting are retired. Tax (founder 2026-12-09, replaces 1% buy / 3% sell split four
// ways): 1% buy / 1% sell, FROSTY's share 50% holders in USDC, 25% auto-liquidity, 25% team;
// the treasury earns from platform revenue instead. Full terms at docs.frostylabs.ai/docs/tokenomics.
//
// Founder 2026-12-01: the section shows where FROSTY is used on each platform, then what
// every holder gets. A use inside FrostyFi Agents alone is not decided, so none is listed.
const USE_COUNT = 3;

// What every holder gets, in the order of `frostyDao.pillars`: fixed supply, USDC
// rewards, liquidity that only grows.
const PILLARS = [Coins, HandCoins, Droplets];

const container: Variants = {
	hidden: {},
	visible: { transition: { staggerChildren: 0.08 } },
};

const item: Variants = {
	hidden: { opacity: 0, y: 28 },
	visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE_OUT } },
};

const USD = { style: 'currency', currency: 'USD' } as const;
const COMPACT_USD = { ...USD, notation: 'compact', maximumFractionDigits: 1 } as const;
const COMPACT = { notation: 'compact', maximumFractionDigits: 2 } as const;
const PERCENT = { style: 'percent', maximumFractionDigits: 2 } as const;
const UTC_DAY = { month: 'short', day: 'numeric', timeZone: 'UTC' } as const;
const FROSTY_SUPPLY = 1_000_000_000;

// Founder 2026-12-11: the weekly buyback, live. Burned total from BaseStonk (the burn address's
// balance); fees and buybacks from the Treasury Safe's public record, refreshed hourly. Each part
// shows only when its source answered.
function Buybacks({ live, buybacks }: { live: FrostyLive | null; buybacks: FrostyBuybacks | null }) {
	const t = useTranslations('frostyDao.buybacks');
	const format = useFormatter();
	const usd = (value: number) => format.number(value, USD);
	const bought = (buyback: Buyback) =>
		t('bought', { usdc: usd(buyback.usdcSpent), frosty: format.number(buyback.frostyBurned, COMPACT) });
	const week = (row: BuybackWeek) => format.dateTimeRange(new Date(row.weekStart), new Date(row.weekEnd), UTC_DAY);
	const burned = live?.burnedFrosty ?? null;
	const last = buybacks?.lastBuyback ?? null;
	return (
		<motion.section
			variants={item}
			aria-labelledby='frosty-buybacks-title'
			className='mt-4 max-w-3xl rounded-2xl border border-white/10 bg-[#0a0b0d] p-5'
		>
			<h3 id='frosty-buybacks-title' className='font-medium text-white'>
				{t('title')}
			</h3>
			{(burned !== null || buybacks) && (
				<dl className='mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3'>
					{burned !== null && (
						<div>
							<dt className='mono-label text-[#8a919e]'>{t('burned')}</dt>
							<dd className='mt-1 font-mono text-lg text-white tabular-nums'>
								{format.number(burned, COMPACT)}
								<span className='mt-0.5 block font-sans text-xs text-[#8a919e]'>
									{t('ofSupply', { percent: format.number(burned / FROSTY_SUPPLY, PERCENT) })}
								</span>
							</dd>
						</div>
					)}
					{buybacks && (
						<>
							<div>
								<dt className='mono-label text-[#8a919e]'>{t('feesThisWeek')}</dt>
								<dd className='mt-1 font-mono text-lg text-white tabular-nums'>
									{usd(buybacks.feesThisWeek)}
									<span className='mt-0.5 block font-sans text-xs text-[#8a919e]'>
										{t('toBuyback', { usdc: usd(buybacks.feesThisWeek / 2) })}
									</span>
								</dd>
							</div>
							<div>
								<dt className='mono-label text-[#8a919e]'>{t('lastBuyback')}</dt>
								<dd className='mt-1 text-sm text-white tabular-nums'>
									{last ? (
										<a
											href={`https://basescan.org/tx/${last.tx}`}
											aria-label={t('tx')}
											className='underline decoration-white/30 underline-offset-4 transition-colors hover:text-[#3c8aff]'
										>
											{bought(last)} · {format.dateTime(new Date(last.executedAt), UTC_DAY)}
										</a>
									) : (
										t('none')
									)}
								</dd>
							</div>
						</>
					)}
				</dl>
			)}
			{buybacks && (
				<div className='mt-5 overflow-x-auto'>
					<table className='w-full text-left text-sm'>
						<thead>
							<tr className='mono-label text-[#8a919e]'>
								<th scope='col' className='pb-2 font-normal'>{t('colWeek')}</th>
								<th scope='col' className='pb-2 text-right font-normal'>{t('colFees')}</th>
								<th scope='col' className='pb-2 text-right font-normal'>{t('colBought')}</th>
							</tr>
						</thead>
						<tbody>
							{buybacks.weeks.map((row) => (
								<tr key={row.weekStart} className='border-t border-white/5'>
									<td className='py-2 pr-4 text-[#b1b7c3]'>{week(row)}</td>
									<td className='py-2 pr-4 text-right font-mono text-white tabular-nums'>{usd(row.usdcFees)}</td>
									<td className='py-2 text-right font-mono text-white tabular-nums'>
										{row.buyback ? bought(row.buyback) : t('thisWeek')}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
			<p className='mt-4 text-sm text-[#b1b7c3]'>{t('note')}</p>
			<p className='mt-2 text-xs text-[#8a919e]'>{buybacks ? t('source') : t('noData')}</p>
		</motion.section>
	);
}

export function FrostyDao({ live, buybacks }: { live: FrostyLive | null; buybacks: FrostyBuybacks | null }) {
	const t = useTranslations('frostyDao');
	const format = useFormatter();
	// Founder 2026-12-09: FROSTY's market numbers from BaseStonk, shown only when the API answered.
	// Founder 2026-12-19: plus the USDC paid to holders so far, when BaseStonk's facts answered.
	const paid = live?.paidToHolders ?? null;
	const stats: { key: string; value: string; note?: string }[] = live
		? [
				{ key: 'price', value: format.number(live.priceUsd, { ...USD, maximumSignificantDigits: 3 }) },
				{ key: 'marketCap', value: format.number(live.marketcapUsd, COMPACT_USD) },
				{ key: 'holders', value: format.number(live.holders, { maximumFractionDigits: 0 }) },
				{ key: 'volume24h', value: format.number(live.volume24hUsd, COMPACT_USD) },
				...(paid
					? [{ key: 'paidToHolders', value: format.number(paid.usd, USD), note: t('live.paidWallets', { count: paid.wallets }) }]
					: []),
			]
		: [];
	return (
		<section
			id='frostydao'
			className='relative overflow-hidden border-y border-white/5 bg-[#121317]'
		>
			<div className='relative mx-auto max-w-6xl px-6 py-28'>
				<motion.div
					variants={container}
					initial='hidden'
					whileInView='visible'
					viewport={{ once: true, margin: '-15%' }}
				>
					<motion.span variants={item} className='mono-label block text-[#3c8aff]'>
						{t('eyebrow')}
					</motion.span>
					<motion.h2
						variants={item}
						className='mt-3 max-w-2xl text-4xl font-semibold tracking-tight md:text-5xl'
					>
						{t('headline')}{' '}
						<span className='aurora-text'>{t('headlineAccent')}</span>
					</motion.h2>
					<motion.p variants={item} className='mt-4 max-w-2xl text-[#b1b7c3]'>
						{t('subhead')}
					</motion.p>

					{/* Live since 2026-12-09: the contract always, the market numbers when BaseStonk answered */}
					<motion.div
						variants={item}
						className='mt-6 max-w-3xl rounded-2xl border border-[#3c8aff]/30 bg-[#3c8aff]/[0.06] p-5'
					>
						<div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-sm'>
							<span className='inline-flex items-center gap-2 text-[#3c8aff]'>
								<span className='h-1.5 w-1.5 shrink-0 rounded-full bg-[#3c8aff]' />
								{t('live.label')}
							</span>
							<a
								href={SITE.frostyBasescan}
								aria-label={t('live.contract')}
								className='min-w-0 font-mono text-[#b1b7c3] wrap-break-word transition-colors hover:text-white'
							>
								{SITE.frostyToken}
							</a>
							<a
								href={SITE.frostyTrade}
								className='font-medium text-white transition-colors hover:text-[#3c8aff] sm:ml-auto'
							>
								{t('live.trade')} →
							</a>
						</div>
						{stats.length > 0 && (
							<dl
								className={`mt-4 grid grid-cols-2 gap-4 ${stats.length > 4 ? 'sm:grid-cols-3 lg:grid-cols-5' : 'sm:grid-cols-4'}`}
							>
								{stats.map((stat) => (
									<div key={stat.key}>
										<dt className='mono-label text-[#8a919e]'>{t(`live.${stat.key}`)}</dt>
										<dd className='mt-1 font-mono text-lg text-white tabular-nums'>
											{stat.value}
											{stat.note && (
												<span className='mt-0.5 block font-sans text-xs text-[#8a919e]'>{stat.note}</span>
											)}
										</dd>
									</div>
								))}
							</dl>
						)}
						<p className='mt-3 text-xs text-[#8a919e]'>
							{stats.length > 0 ? t('live.source') : t('live.noData')}
						</p>
					</motion.div>

					<Buybacks live={live} buybacks={buybacks} />

					<motion.h3 variants={item} className='mt-14 text-[22px] font-medium text-white'>
						{t('usesTitle')}
					</motion.h3>
					<motion.div
						variants={container}
						className='mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'
					>
						{Array.from({ length: USE_COUNT }, (_, index) => (
							<motion.div
								key={index}
								variants={item}
								className='flex flex-col rounded-2xl border border-white/10 bg-[#0a0b0d] p-6'
							>
								<span className='mono-label text-[#3c8aff]'>{t(`uses.${index}.tag`)}</span>
								<h4 className='mt-2.5 text-lg font-medium text-white'>
									{t(`uses.${index}.title`)}
								</h4>
								<p className='mt-1.5 text-sm text-[#b1b7c3]'>{t(`uses.${index}.body`)}</p>
							</motion.div>
						))}
					</motion.div>

					<motion.h3 variants={item} className='mt-14 text-[22px] font-medium text-white'>
						{t('holdersTitle')}
					</motion.h3>
					<motion.div
						variants={container}
						className='mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'
					>
						{PILLARS.map((Icon, index) => (
							<motion.div
								key={index}
								variants={item}
								className='group flex flex-col rounded-2xl border border-white/10 bg-white/[0.02] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-white/25 hover:bg-white/[0.04]'
							>
								<span className='flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-[#3c8aff]'>
									<Icon className='h-5 w-5' strokeWidth={1.75} />
								</span>
								<h4 className='mt-5 text-lg font-medium text-white'>
									{t(`pillars.${index}.title`)}
								</h4>
								<p className='mt-1.5 text-sm text-[#b1b7c3]'>
									{t(`pillars.${index}.body`)}
								</p>
							</motion.div>
						))}
					</motion.div>

					<motion.div
						variants={item}
						className='mt-8 rounded-2xl border border-[#3c8aff]/20 bg-[#3c8aff]/[0.05] p-6 sm:p-7'
					>
						<span className='mono-label block text-[#3c8aff]'>
							{t('callout.label')}
						</span>
						<p className='mt-2 max-w-3xl text-[#b1b7c3]'>
							{t('callout.body')}{' '}
							<span className='text-white'>{t('callout.accent')}</span>
							{t('callout.bodyEnd')}
						</p>
					</motion.div>

					<motion.div
						variants={item}
						className='mt-8 flex flex-wrap items-center gap-4'
					>
						<a
							href={SITE.tokenDocs}
							className='inline-flex items-center rounded-lg bg-[#0000ff] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90'
						>
							{t('cta.tokenomics')} →
						</a>
						<a
							href={SITE.appUrl}
							className='inline-flex items-center rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-white/35'
						>
							{t('cta.agents')}
						</a>
						<a
							href={SITE.fundsUrl}
							className='inline-flex items-center rounded-lg border border-white/15 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-white/35'
						>
							{t('cta.funds')}
						</a>
					</motion.div>
				</motion.div>
			</div>
		</section>
	);
}
