'use client';
import { Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

// The FrostyFi Hedge Funds tour on YouTube (founder 2026-12-09). Click to play: until the
// click the page shows our own poster (a frame of the video) and loads nothing from YouTube;
// the player then comes from youtube-nocookie.com.
export const TOUR_VIDEO_ID = '2-5dPQPTnMk';
export const TOUR_EMBED_URL = `https://www.youtube-nocookie.com/embed/${TOUR_VIDEO_ID}?autoplay=1&rel=0`;
export const TOUR_POSTER = '/video/frostyfi-tour-poster.webp';

export function VideoTour() {
	const t = useTranslations('hedgeFunds.video');
	const [playing, setPlaying] = useState(false);
	return (
		<div className='mx-auto max-w-4xl'>
			<div className='relative aspect-video overflow-hidden rounded-2xl border border-[#3c8aff]/25 bg-[#0a0b0d]'>
				{playing ? (
					<iframe
						src={TOUR_EMBED_URL}
						title={t('title')}
						allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
						allowFullScreen
						referrerPolicy='strict-origin-when-cross-origin'
						className='absolute inset-0 h-full w-full'
					/>
				) : (
					<button
						type='button'
						onClick={() => setPlaying(true)}
						aria-label={t('play')}
						className='group absolute inset-0 h-full w-full cursor-pointer'
					>
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img
							src={TOUR_POSTER}
							alt=''
							width={1280}
							height={720}
							loading='lazy'
							className='block h-full w-full object-cover opacity-80 transition-opacity duration-300 group-hover:opacity-100'
						/>
						<span className='absolute inset-0 flex items-center justify-center'>
							<span className='flex h-16 w-16 items-center justify-center rounded-full bg-[#0000ff] text-white shadow-lg shadow-black/40 transition-transform duration-300 group-hover:scale-105'>
								<Play className='ml-1 h-7 w-7' fill='currentColor' strokeWidth={1.5} />
							</span>
						</span>
					</button>
				)}
			</div>
			<p className='mt-3 text-center text-sm text-[#b1b7c3]'>{t('caption')}</p>
		</div>
	);
}
