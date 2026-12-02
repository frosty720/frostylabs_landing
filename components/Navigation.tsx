'use client';

import { useEffect, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import Image from 'next/image';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { Menu, X, Github } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SUPPORTED_LOCALES } from '@/lib/const';
import { SITE } from '@/lib/site';

interface NavLink {
	href: string;
	label: string;
	external?: boolean;
	icon?: React.ReactNode;
	/** Desktop shows the icon alone; the label stays for screen readers and the mobile menu. */
	iconOnly?: boolean;
}

interface CtaLink {
	href: string;
	label: string;
	className: string;
}

export function Navigation() {
	const t = useTranslations('nav');
	const locale = useLocale();
	const router = useRouter();
	const pathname = usePathname();
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [scrolled, setScrolled] = useState(false);

	useEffect(() => {
		const handleScroll = () => {
			setScrolled(window.scrollY > 16);
		};
		window.addEventListener('scroll', handleScroll, { passive: true });
		return () => window.removeEventListener('scroll', handleScroll);
	}, []);

	// Navigate to the same page under the new locale, so the language change is a
	// real URL change Google can crawl rather than a cookie flip.
	const handleLocaleChange = (newLocale: string) => {
		router.replace(pathname, { locale: newLocale });
	};

	const currentLocale = SUPPORTED_LOCALES.find((l) => l.code === locale);

	const navLinks: NavLink[] = [
		{ href: '/#how', label: t('agents') },
		{ href: '/#hedge-funds', label: t('hedgeFunds') },
		{ href: '/#frostydao', label: t('frosty') },
		{ href: '/#roadmap', label: t('roadmap') },
		{ href: '/#pricing', label: t('pricing') },
		{ href: '/blog', label: t('blog') },
		{ href: '/about', label: t('about') },
		{ href: SITE.docs, label: t('docs'), external: true },
		{
			href: SITE.github,
			label: t('github'),
			external: true,
			icon: <Github className='w-4 h-4' />,
			iconOnly: true,
		},
	];

	// One button per platform (founder 2026-12-01): white opens FrostyFi Agents, Base blue
	// opens FrostyFi Hedge Funds, the same pairing as the hero cards.
	const ctaLinks: CtaLink[] = [
		{ href: SITE.appUrl, label: t('ctaAgents'), className: 'bg-white text-[#0a0b0d]' },
		{ href: SITE.fundsUrl, label: t('ctaFunds'), className: 'bg-[#0000ff] text-white' },
	];

	return (
		<nav
			className={[
				'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
				scrolled
					? 'bg-[#0a0b0d]/70 backdrop-blur-md border-b border-white/5'
					: 'bg-transparent border-b border-transparent',
			].join(' ')}
		>
			<div className='container mx-auto px-6 py-4'>
				<div className='flex items-center justify-between'>
					{/* Wordmark */}
					<Link href='/' className='flex items-center gap-2.5 group'>
						<Image
							src={SITE.logo}
							alt={`${SITE.name} logo`}
							width={36}
							height={36}
							className='rounded-lg'
						/>
						<span className='font-display text-lg font-semibold tracking-tight aurora-text'>
							{SITE.name}
						</span>
					</Link>

					{/* Desktop Navigation */}
					<div className='hidden xl:flex items-center gap-4 2xl:gap-6 whitespace-nowrap'>
						{navLinks.map((link) => (
							<a
								key={link.href}
								href={link.href}
								target={link.external ? '_blank' : undefined}
								rel={link.external ? 'noopener noreferrer' : undefined}
								className='flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors duration-200'
							>
								{link.icon}
								{link.iconOnly ? <span className='sr-only'>{link.label}</span> : link.label}
							</a>
						))}

						{/* Language Selector */}
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant='outline'
									aria-label={currentLocale?.name}
									className='bg-white/5 text-white/70 border border-white/10 rounded-lg px-3 py-1.5 text-sm hover:border-white/20 hover:text-white hover:bg-white/10 transition-all duration-200'
								>
									{locale.toUpperCase()}
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent className='bg-[#121317] border-white/10'>
								{SUPPORTED_LOCALES.map((loc) => (
									<DropdownMenuItem
										key={loc.code}
										onClick={() => handleLocaleChange(loc.code)}
										className='text-white/70 hover:text-white hover:bg-white/5 cursor-pointer transition-colors'
									>
										{loc.name}
									</DropdownMenuItem>
								))}
							</DropdownMenuContent>
						</DropdownMenu>

						{/* One CTA per platform */}
						{ctaLinks.map((cta) => (
							<a
								key={cta.href}
								href={cta.href}
								target='_blank'
								rel='noopener noreferrer'
								className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold hover:opacity-90 transition-opacity duration-200 ${cta.className}`}
							>
								{cta.label}
							</a>
						))}
					</div>

					{/* Mobile Menu Button */}
					<button
						className='xl:hidden text-white/70 hover:text-white transition-colors'
						onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
						aria-label='Toggle mobile menu'
					>
						{mobileMenuOpen ? <X className='w-6 h-6' /> : <Menu className='w-6 h-6' />}
					</button>
				</div>

				{/* Mobile Menu */}
				{mobileMenuOpen && (
					<div className='xl:hidden mt-4 pb-4 border-t border-white/5 pt-4'>
						<div className='flex flex-col gap-4'>
							{navLinks.map((link) => (
								<a
									key={link.href}
									href={link.href}
									target={link.external ? '_blank' : undefined}
									rel={link.external ? 'noopener noreferrer' : undefined}
									className='flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors'
									onClick={() => setMobileMenuOpen(false)}
								>
									{link.icon}
									{link.label}
								</a>
							))}

							{/* Mobile CTAs, one per platform */}
							{ctaLinks.map((cta) => (
								<a
									key={cta.href}
									href={cta.href}
									target='_blank'
									rel='noopener noreferrer'
									className={`inline-flex items-center justify-center px-4 py-2 rounded-full text-sm font-semibold hover:opacity-90 transition-opacity duration-200 ${cta.className}`}
									onClick={() => setMobileMenuOpen(false)}
								>
									{cta.label}
								</a>
							))}

							{/* Mobile Language Selector */}
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button
										variant='outline'
										className='bg-white/5 text-white/70 border border-white/10 rounded-lg px-3 py-2 text-sm hover:border-white/20 transition-colors w-full'
									>
										{currentLocale?.name || '🇺🇸 English'}
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent className='bg-[#121317] border-white/10 w-full'>
									{SUPPORTED_LOCALES.map((loc) => (
										<DropdownMenuItem
											key={loc.code}
											onClick={() => {
												handleLocaleChange(loc.code);
												setMobileMenuOpen(false);
											}}
											className='text-white/70 hover:text-white hover:bg-white/5 cursor-pointer'
										>
											{loc.name}
										</DropdownMenuItem>
									))}
								</DropdownMenuContent>
							</DropdownMenu>
						</div>
					</div>
				)}
			</div>
		</nav>
	);
}
