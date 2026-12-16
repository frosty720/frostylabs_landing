import { A, Callout, Figure, H2, LI, Lead, OL, P, Step, Strong, UL } from '@/components/blog/prose';

export function YieldVaultsExplained() {
	return (
		<>
			<Lead>
				FrostyFi funds can earn trading fees on tokenized stocks on Base, then protect that position with a stock
				perp, all from one form.
			</Lead>

			<P>
				This post explains how it works: where the yield comes from, what the keeper does all day, what happens
				when you press Set up, and the three ways to hedge.
			</P>

			<Callout>
				<Strong>The short version</Strong>
				<UL>
					<LI>
						A yield vault pairs USDC with a tokenized stock, such as NVDAc or MSTRc, and provides liquidity in
						that stock&apos;s Aero pool inside a tight price range.
					</LI>
					<LI>It earns the trading fees swappers pay. There are no reward tokens and no emissions.</LI>
					<LI>
						Our keeper moves the range back around the price when the market moves, and reinvests the fees
						every day.
					</LI>
					<LI>One form buys the stock, deposits it, and sets up the hedge in a single wallet confirmation.</LI>
					<LI>
						Hedges use Veranta&apos;s stock perps on Base. You can short now, let trailing protect short for you
						when the price falls, or stay delta-neutral all the time.
					</LI>
				</UL>
			</Callout>


			<H2>What a yield vault is</H2>
			<P>
				Every vault holds two tokens: USDC and one tokenized stock. Coinbase issues these stock tokens on Base,
				and each trades in a USDC pool on Aero, Base&apos;s main DEX.
			</P>
			<P>
				Instead of spreading its money over every possible price, the vault places it in a narrow range around
				the current price, about 5% above and 5% below. Every swap that trades through that range pays a fee, and
				the vault collects its share in both tokens.
			</P>
			<P>
				The vaults are built on Beefy&apos;s audited concentrated-liquidity vaults (CLM). The range logic is
				Beefy&apos;s; what we set ourselves is the width of the range and when it moves.
			</P>
			<P>
				A fund holds the vault&apos;s shares like any other token. They count in the fund&apos;s value, which is
				priced from oracles, never from the pool&apos;s own price.
			</P>

			<H2>Where the high APY comes from</H2>
			<P>The yield is trading fees. Three things push it far above a normal savings rate.</P>
			<OL>
				<li>
					<Strong>Busy pools.</Strong> The stock pools on Aero see a lot of trading: about 1,000 to 1,800 swaps
					an hour per pool when we measured three of them in late November. Every one pays a fee.
				</li>
				<li>
					<Strong>Few liquidity providers share the fees.</Strong> On Aero, a liquidity provider either stakes
					for AERO rewards or stays unstaked and earns the trading fees, never both. Most stake. Our vaults never
					stake, so they share the pool&apos;s fees with only the other unstaked providers (Aero keeps 5% of
					those fees).
				</li>
				<li>
					<Strong>Concentration.</Strong> A range of about ±5% puts every dollar where the trading happens. The
					same dollar spread over every price from zero to infinity would earn a small fraction of that.
				</li>
			</OL>
			<P>
				Aero&apos;s pool fees also rise when the market gets busy. On the pools we measured, the fee per swap was
				usually 0.02% to 0.04% and went up to about 1% in bursts. So volatile days pay the most.
			</P>
			<P>
				<Strong>How the number on the board is calculated.</Strong> The APR is the fees a vault actually
				harvested over the last 7 days, after FrostyFi&apos;s fee, divided by the vault&apos;s value and
				annualized. The headline APY reinvests that daily, as the keeper does. A new vault shows an estimate
				(&quot;est.&quot;) from the pool&apos;s fee growth until it has 7 days of its own harvests.
			</P>
			<P>
				<Strong>What the number is not.</Strong> It is not a promise, and it is not your whole return. The rate
				moves with trading every day. And the vault holds the stock: when the stock falls, the vault&apos;s value
				falls with it, fees or no fees. The board&apos;s &quot;vs holding · 7d&quot; figure shows that side: one
				share&apos;s two tokens now against 7 days ago, which is the harvests minus the range losses. That stock
				risk is why every vault on FrostyFi comes with a hedge (more below).
			</P>
			<P>
				<Strong>FrostyFi&apos;s fee:</Strong> 9.5% of the trading fees a vault earns, taken in both tokens. Never
				your principal.
			</P>

			<Figure
				src='/screenshots/yield-vaults/2-vault-page.png'
				alt='The USDC-NVDAc vault page: pool TVL, estimated APY and APR, the strategy description, vs-holding figures, range and fees collected'
				width={2880}
				height={1240}
				caption='USDC-NVDAc on December 16: an estimated 230% APR (888% APY compounded). The "vs holding" figures show what range losses took over 7 and 30 days.'
			/>

			<H2>How the keeper keeps the range in place</H2>
			<P>A range only earns while the price is inside it. Stocks move, so the range has to follow.</P>
			<P>
				FrostyFi&apos;s keeper checks every vault every few minutes. When the price has moved half way from the
				centre of the range to its edge, the keeper re-centres: it moves the range back around the current price.
				We used to wait for the edge, but by then the vault holds only one of its two tokens and the new range
				starts almost empty. At half way it still holds both.
			</P>
			<P>Before a re-centre, the keeper checks two things:</P>
			<UL>
				<LI>
					<Strong>The pool is calm.</Strong> It waits out sudden jumps in the pool&apos;s price.
				</LI>
				<LI>
					<Strong>The pool agrees with the oracle.</Strong> The pool&apos;s price must be within 1% of the
					stock&apos;s oracle price. Nobody can push the pool to make the vault re-range at a bad price.
				</LI>
			</UL>
			<P>
				None of this waits for Wall Street. The pools trade around the clock, so the vaults keep earning,
				re-centring and harvesting at night and over weekends; the fees are just lower when trading is quiet.
				Since November 20, 212 of the 407 re-centres on our stock vaults happened outside US market hours, 63 of
				them at weekends.
			</P>
			<P>
				A re-centre never swaps. Whatever doesn&apos;t fit in the new range sits just beside the price as a
				one-sided order. Think of the vault as a ladder of limit orders: it sells a little stock as the price
				rises and buys a little as it falls.
			</P>
			<P>
				Once a day the keeper harvests: it collects the fees in both tokens, takes FrostyFi&apos;s cut, and puts
				the rest back into the range. That is the compounding in the APY.
			</P>
			<P>
				If the keeper ever stops, a vault that drifts out of its range simply earns nothing until the range moves
				again. No money is lost.
			</P>

			<H2>One-click setup</H2>
			<P>
				A hedged vault position used to take six steps on three screens: buy the stock, deposit, open a perp
				account, turn on Automation, move cash for the hedge, and save the protection. Six wallet confirmations.
			</P>
			<P>
				Now every vault card has a <Strong>Set up</Strong> tab. You type how much USDC to invest, pick the
				protection (none, trailing protect or delta-neutral) and, for trailing protect, the trail and leverage.
				The form lists exactly what it will do:
			</P>
			<OL>
				<li>Buy NVDAc with part of the USDC</li>
				<li>Deposit USDC and NVDAc in the vault</li>
				<li>Open the fund&apos;s perp account (the first time only)</li>
				<li>Move USDC to the perp account for the hedge</li>
				<li>Turn on Automation for 90 days</li>
				<li>Save the protection on NVDA</li>
			</OL>
			<P>
				Press Set up and your wallet shows <Strong>one confirmation</Strong>: a MetaMask smart account sends the
				whole list as one transaction. Other wallets confirm each step, and the form marks each one as it goes.
				Steps the fund has already done, such as opening its perp account, are left out.
			</P>
			<P>
				<Strong>Adding to a position you&apos;ve already set up takes more than one confirmation.</Strong> Once
				Automation is on, every fund action also values the fund&apos;s perp account across Veranta&apos;s markets,
				which makes each step heavier, and a wallet bundle has a gas limit. So the form splits the list: each
				confirmation carries as much as fits, and a step that needs fresh prices may have them stored first, in a
				transaction of their own. The form marks each part before you confirm it.
			</P>
			<P>
				The form also handles the details: the stock is bought for you, the deposit waits until the pool&apos;s
				price is calm, and whatever the vault doesn&apos;t take stays in the fund. The hedge cash comes on top of
				the amount you invest: at 2x leverage it is about half the vault&apos;s value, less whatever the perp
				account already holds.
			</P>

			<div className='mx-auto max-w-sm'>
				<Figure
					src='/screenshots/yield-vaults/3-setup-form.png'
					alt='The Set up tab on the NVDA vault: 100 USDC to invest, trailing protect at 5% and 2x, and the four steps the form will send'
					width={728}
					height={1198}
					caption='100 USDC into the NVDA vault with trailing protect at 5% and 2x. This fund already has its perp account and Automation, so the form lists four steps.'
				/>
			</div>

			<H2>Hedging: three ways</H2>
			<P>
				Every stock vault on FrostyFi has a Veranta perp market for its stock; we don&apos;t list a vault we
				can&apos;t hedge. Hedges run through the fund&apos;s own Veranta perp account, a contract the fund owns.
			</P>
			<P>
				<Strong>What gets hedged.</Strong> As the price falls through the range, the vault keeps buying stock
				with its USDC; below the range it holds only stock. So the value at risk is the whole vault, not just the
				stock it holds today. Hedges are sized on the vault&apos;s whole value: what a withdrawal would pay right
				now.
			</P>

			<Step n={1} title='Hedge now'>
				<P>
					The Hedge button on the desk opens a short the size of the holding, in one transaction. It stays open
					until you close it. Use it when you have a view and want to act on it yourself.
				</P>
			</Step>

			<div className='mx-auto max-w-sm'>
				<Figure
					src='/screenshots/yield-vaults/4-hedge-ticket.png'
					alt='The hedge ticket on the fund desk, sizing a short on the stock to the fund holding including the USDC beside it in yield vaults'
					width={678}
					height={1250}
					caption='The hedge ticket on an ANT vault: 0.0943 ANT inside the vault plus $104.44 of USDC beside it, so the short is sized at 0.8791 ANT.'
				/>
			</div>

			<Step n={2} title='Trailing protect'>
				<P>Trailing protect is a hedge that&apos;s on in a downtrend and off on the way up.</P>
				<P>
					You choose a trail, say 5%. The keeper tracks the stock&apos;s high. If the price falls 5% from that
					high, the keeper opens a short the size of the whole vault. It also places a stop on Veranta at the old
					high, so when the price recovers, the short closes by itself, even if the keeper is offline. Then it
					waits for the next fall. If you add to the vault, the keeper grows its hedge to match.
				</P>
				<P>
					The cost: every time the price drops, the short opens, and the price then recovers, you pay about the
					trail percentage plus fees. A wider trail means fewer false alarms but a later hedge. The tightest
					trail the keeper will run is 0.5%.
				</P>
			</Step>

			<Step n={3} title='Delta-neutral autopilot'>
				<P>
					The autopilot keeps a short equal to the stock the fund holds, inside vaults included, all the time.
					As the vault&apos;s mix changes, it resizes the short whenever the gap passes a small band. The fund
					then earns the pool&apos;s fees with no exposure to the stock&apos;s direction.
				</P>
				<P>The cost: when the stock rises, the short loses the whole way up. You give up the upside to keep the fees.</P>
			</Step>

			<div className='mx-auto max-w-sm'>
				<Figure
					src='/screenshots/yield-vaults/5-protect-panel.png'
					alt='The protection panel for an ANT vault: trailing stop, trailing protect (selected) and the delta-neutral autopilot, with trail, leverage and the hedge sizing'
					width={618}
					height={1720}
					caption='The protection panel. The vault counts at its whole value: $11.41 of ANTc plus $105.62 of USDC beside it.'
				/>
			</div>

			<P>
				<Strong>Automation: what the keeper can and can&apos;t do.</Strong> The keeper acts through Automation, a
				revocable delegation on the fund&apos;s perp account. It can open and close trades. It can never
				withdraw. You can turn it off at any time, and the set-up form turns it on for 90 days.
			</P>
			<P>
				Because the keeper can&apos;t move money, the hedge is paid from USDC sitting on the perp account. The
				set-up form moves that USDC there for you. Stock perps trade during US market hours, so a hedge
				can&apos;t open or close while the market is shut.
			</P>

			<Figure
				src='/screenshots/yield-vaults/6-hedges-table.png'
				alt="A fund desk's Hedges and protection table: MSTR, ANT and SNDK vaults with automated trailing protect, each with its holding, hedge and net result"
				width={2184}
				height={862}
				caption='KalyFund on December 16, trailing protect (2% trail, 2x) on three vaults. On MSTR the vault was down $168.66 and the short up $225.39.'
			/>

			<H2>The risks, plainly</H2>
			<UL>
				<LI>
					<Strong>Stock price.</Strong> An unhedged vault rises and falls with its stock.
				</LI>
				<LI>
					<Strong>Range losses.</Strong> In fast markets the vault sells low and buys high as it follows the
					price; the fees have to cover that. The &quot;vs holding&quot; figure shows how it went over the last
					7 days.
				</LI>
				<LI>
					<Strong>Hedge costs.</Strong> Trailing protect pays for every false alarm, the autopilot gives up the
					upside, and perps carry funding.
				</LI>
				<LI>
					<Strong>Smart contracts.</Strong> The vaults run on Beefy&apos;s audited contracts and FrostyFi&apos;s
					own fund and hedge contracts. No code is free of risk. The vaults are upgradeable: one key, the vault
					factory owner&apos;s, can change every vault&apos;s strategy code.
				</LI>
			</UL>

			<H2>Get started</H2>
			<P>
				Open <A href='https://frostyfi.fund'>frostyfi.fund</A>, connect the wallet that manages your fund, open{' '}
				<Strong>Yield</Strong>, pick a vault and press <Strong>Set up</Strong>.
			</P>
		</>
	);
}
