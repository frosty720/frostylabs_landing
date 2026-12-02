'use client';

import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Check } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { SITE } from '@/lib/site';

type Tier = {
	key: 'free' | 'pro' | 'enterprise';
	featureCount: number;
	popular?: boolean;
};

const tiers: Tier[] = [
	{ key: 'free', featureCount: 7 },
	{ key: 'pro', featureCount: 10, popular: true },
	{ key: 'enterprise', featureCount: 10 },
];

export function Pricing() {
	const t = useTranslations('pricing');

	return (
		<section id='pricing' className='relative py-24 overflow-hidden'>

			<div className='container mx-auto px-6'>
				{/* Section heading */}
				<motion.div
					initial={{ opacity: 0, y: 20 }}
					whileInView={{ opacity: 1, y: 0 }}
					viewport={{ once: true }}
					transition={{ duration: 0.5 }}
					className='mb-16 text-center'
				>
					<h2 className='mt-4 text-4xl font-bold tracking-tight md:text-5xl'>
						<span className='aurora-text'>{t('title')}</span>
					</h2>
					<p className='mx-auto mt-4 max-w-2xl text-[#b1b7c3]'>{t('subtitle')}</p>
				</motion.div>

				{/* Tier cards */}
				<div className='mx-auto grid max-w-5xl gap-6 md:grid-cols-3'>
					{tiers.map((tier, index) => (
						<motion.div
							key={tier.key}
							initial={{ opacity: 0, y: 30 }}
							whileInView={{ opacity: 1, y: 0 }}
							whileHover={{ y: -8 }}
							viewport={{ once: true }}
							transition={{ duration: 0.45, delay: index * 0.1, type: 'spring', stiffness: 280 }}
							className='relative'
						>
							{/* Popular glow ring */}
							{tier.popular && (
								<div className='pointer-events-none absolute -inset-px rounded-2xl bg-[#0000ff]/40 blur-sm' />
							)}

							<div
								className={[
									'relative flex h-full flex-col rounded-2xl border bg-white/[0.03] p-8 backdrop-blur-md transition-shadow duration-300',
									tier.popular
										? 'border-[#3c8aff]/40 shadow-lg shadow-[#0000ff]/10'
										: 'border-white/10 hover:border-white/20',
								].join(' ')}
							>
								{/* Most popular pill */}
								{tier.popular && (
									<div className='absolute -top-3.5 left-1/2 -translate-x-1/2'>
										<span className='mono-label rounded-full bg-[#0000ff] px-5 py-1 text-white shadow-md'>
											{t(`${tier.key}.badge`)}
										</span>
									</div>
								)}

								{/* Tier icon + name */}
								<div className='mb-6 text-center'>
									<span className='text-4xl'>{t(`${tier.key}.emoji`)}</span>
									<h3
										className={[
											'mono-label mt-3 text-base',
											tier.popular ? 'text-[#3c8aff]' : tier.key === 'enterprise' ? 'text-[#3c8aff]' : 'text-[#b1b7c3]',
										].join(' ')}
									>
										{t(`${tier.key}.name`)}
									</h3>
									<div className='mt-2 text-4xl font-bold text-white'>{t(`${tier.key}.price`)}</div>
									<div className='mt-1 text-sm text-[#b1b7c3]'>{t(`${tier.key}.description`)}</div>
								</div>

								{/* Feature list */}
								<ul className='mb-8 flex-1 space-y-3'>
									{Array.from({ length: tier.featureCount }).map((_, i) => (
										<li key={i} className='flex items-start gap-3 text-sm text-[#cbd5e1]'>
											<Check
												className={[
													'mt-0.5 h-4 w-4 shrink-0',
													tier.popular
														? 'text-[#3c8aff]'
														: tier.key === 'enterprise'
														? 'text-[#3c8aff]'
														: 'text-[#b1b7c3]',
												].join(' ')}
											/>
											{t(`${tier.key}.features.${i}`)}
										</li>
									))}
								</ul>

								{/* CTA */}
								<Link href={SITE.appUrl} target='_blank' className='w-full'>
									<Button
										className={[
											'w-full rounded-xl py-5 font-semibold transition-all duration-300',
											tier.popular
												? 'bg-[#0000ff] text-white shadow-md shadow-[#0000ff]/20 hover:opacity-90 border-0'
												: 'border border-white/10 bg-white/5 text-white hover:bg-white/10',
										].join(' ')}
									>
										{t(`${tier.key}.cta`)}
									</Button>
								</Link>
							</div>
						</motion.div>
					))}
				</div>
			</div>
		</section>
	);
}
