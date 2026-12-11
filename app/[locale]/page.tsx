import { Navigation } from '@/components/Navigation';
import { ScrubHero } from '@/components/hero/ScrubHero';
import { TrustStrip } from '@/components/sections/TrustStrip';
import { HowItWorks } from '@/components/sections/HowItWorks';
import { WhatYouCanBuild } from '@/components/sections/WhatYouCanBuild';
import { OnchainProof } from '@/components/sections/OnchainProof';
import { StatsBand } from '@/components/sections/StatsBand';
import { Capabilities } from '@/components/sections/Capabilities';
import { Web3Native } from '@/components/sections/Web3Native';
import { HedgeFunds } from '@/components/sections/HedgeFunds';
import { FrostyDao } from '@/components/sections/FrostyDao';
import { Roadmap } from '@/components/sections/Roadmap';
import { Pricing } from '@/components/Pricing';
import { FAQ } from '@/components/FAQ';
import { Footer } from '@/components/Footer';
import { getFrostyBuybacks } from '@/lib/frostyBuybacks';
import { getFrostyLive } from '@/lib/frostyLive';

export default async function Home() {
	const [frostyLive, frostyBuybacks] = await Promise.all([getFrostyLive(), getFrostyBuybacks()]);
	return (
		<main className='min-h-screen bg-[#0a0b0d] text-[#ffffff]'>
			<Navigation />
			<ScrubHero />
			<TrustStrip />
			<HowItWorks />
			<WhatYouCanBuild />
			<OnchainProof />
			<StatsBand />
			<Capabilities />
			<Web3Native />
			<HedgeFunds />
			<FrostyDao live={frostyLive} buybacks={frostyBuybacks} />
			<Roadmap />
			<Pricing />
			<FAQ />
			<Footer />
		</main>
	);
}
