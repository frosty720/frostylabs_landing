import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import "../globals.css";
import { ThemeProvider } from "@/components/layouts/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import Script from "next/script";
import { ThirdwebProvider } from "thirdweb/react";
import { SITE } from "@/lib/site";
import { LenisProvider } from "@/lib/scroll/lenis-provider";
import { MotionConfigProvider } from "@/components/layouts/motion-config-provider";

const GA_MEASUREMENT_ID = "G-X9XDDBT2WM";

const spaceGrotesk = Space_Grotesk({ variable: '--font-display', subsets: ['latin'], weight: ['400', '500', '700'] });
const jetbrainsMono = JetBrains_Mono({ variable: '--font-mono-accent', subsets: ['latin'], weight: ['400', '500'] });

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

const OG_LOCALES: Record<string, string> = {
  en: 'en_US',
  es: 'es_ES',
  fr: 'fr_FR',
  ja: 'ja_JP',
  ko: 'ko_KR',
  zh: 'zh_CN',
};

/** `/` for English, `/es` etc. for the rest — mirrors `localePrefix: 'as-needed'`. */
function localePath(locale: string): string {
  return locale === routing.defaultLocale ? '/' : `/${locale}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;

  return {
  metadataBase: new URL(SITE.domain),

  // Canonical + hreflang per locale. Without these Google treats the
  // translations as duplicates of the English page instead of indexing them.
  alternates: {
    canonical: localePath(locale),
    languages: {
      ...Object.fromEntries(routing.locales.map((l) => [l, localePath(l)])),
      'x-default': localePath(routing.defaultLocale),
    },
  },
  title: 'FrostyFi — AI agents and onchain hedge funds on Base',
  description: 'Build no-code AI agents that get paid per call with x402 on FrostyFi Agents, and create or invest in tokenized hedge funds on FrostyFi Hedge Funds. Both live on Base.',
  keywords: ['x402', 'x402 payments', 'x402 agents', 'ERC-8004', 'ERC-8004 agents', 'trustless agents', 'on-chain AI agents', 'AI agent identity', 'agent-to-agent payments', 'A2A protocol', 'no-code AI agents', 'AI workflow automation', 'EVM', 'Solana', 'Base', 'onchain hedge fund', 'tokenized hedge fund', 'tokenized stocks', 'yield vaults', 'FrostyFi Agents', 'FrostyFi Hedge Funds'],
  authors: [{ name: 'FrostyFi' }],
  creator: 'FrostyFi',
  publisher: 'FrostyFi',

  // OpenGraph
  openGraph: {
    type: 'website',
    locale: OG_LOCALES[locale] ?? 'en_US',
    url: `${SITE.domain}${localePath(locale)}`,
    siteName: 'FrostyFi',
    title: 'FrostyFi — AI agents and onchain hedge funds on Base',
    description: 'Build no-code AI agents that get paid per call with x402 on FrostyFi Agents, and create or invest in tokenized hedge funds on FrostyFi Hedge Funds. Both live on Base.',
    images: [
      {
        url: '/og-image-2026-12-09.png', // dated name: apps cache preview images by URL (founder 2026-12-09)
        width: 1200,
        height: 630,
        alt: 'FrostyFi Agents and FrostyFi Hedge Funds: AI agents and onchain hedge funds on Base',
      }
    ],
  },

  // Twitter
  twitter: {
    card: 'summary_large_image',
    site: '@FrostyLabsAi',
    creator: '@FrostyLabsAi',
    title: 'FrostyFi — AI agents and onchain hedge funds on Base',
    description: 'Build no-code AI agents that get paid per call with x402 on FrostyFi Agents, and create or invest in tokenized hedge funds on FrostyFi Hedge Funds. Both live on Base.',
    images: ['/twitter-image-2026-12-09.png'],
  },

  // Additional
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  verification: {
    // google: 'your-google-verification-code', // Add when you have it
    // yandex: 'your-yandex-verification-code',
  },

  // base.dev app verification (renders <meta name="base:app_id" content="...">)
  other: {
    'base:app_id': '6a4cf5b515480740c618d8f4',
  },
  };
}

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "FrostyFi",
  "description": "AI agents and onchain hedge funds on Base: FrostyFi Agents and FrostyFi Hedge Funds",
  "url": SITE.domain,
  "logo": `${SITE.domain}/resources/frostylogo.png`,
  "sameAs": [SITE.github, SITE.twitter],
  "contactPoint": {
    "@type": "ContactPoint",
    "contactType": "Customer Support",
    "url": SITE.domain,
  }
};

const softwareSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "FrostyFi Agents",
  "applicationCategory": "DeveloperApplication",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "USD",
    "availability": "https://schema.org/InStock",
    "description": "Free beta access"
  },
  "operatingSystem": "Web",
  "url": SITE.appUrl,
  "description": "The visual platform for AI agents that act on-chain. Build workflows, run them anywhere, pay per call with x402.",
  "screenshot": `${SITE.domain}/recordings/hero-arb-run.poster.jpg`,
  "featureList": [
    "Visual no-code workflow builder",
    "x402 per-call micropayments",
    "EVM + Solana on-chain actions",
    "Agent-to-agent (A2A) protocol",
    "Secure key management with thirdweb Vault",
    "ERC-8004 on-chain agent identity",
    "USDC subscriptions on Base"
  ]
};

// The second platform on this page (founder 2026-12-01): FrostyFi Hedge Funds at frostyfi.fund.
const fundsSchema = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "FrostyFi Hedge Funds",
  "applicationCategory": "FinanceApplication",
  "operatingSystem": "Web",
  "url": SITE.fundsUrl,
  "description": "Create or invest in a tokenized hedge fund on Base. Funds trade stocks, crypto and perps, and earn yield on what they hold.",
  "screenshot": `${SITE.domain}/recordings/hedge-funds-desk.poster.jpg`,
  "featureList": [
    "Tokenized hedge funds with rules on chain",
    "Tokenized stocks and crypto spot",
    "Perps on Veranta",
    "Yield vaults that reinvest every day",
    "Automated trailing hedges",
    "Research reports on any stock, ETF or crypto pair"
  ]
};

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound();
  }
  // Required for the statically-rendered locale segments to resolve messages.
  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <link rel="icon" type="image/png" href="/resources/frostylogo.png" />
        <link rel="apple-touch-icon" href="/resources/frostylogo.png" />

        {/* Google Analytics */}
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_MEASUREMENT_ID}');
          `}
        </Script>

        {/* JSON-LD Schema Markup */}
        <Script
          id="organization-schema"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <Script
          id="software-schema"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareSchema) }}
        />
        <Script
          id="funds-schema"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(fundsSchema) }}
        />
      </head>
      <body className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} antialiased`}>
        <NextIntlClientProvider messages={messages}>
          <ThirdwebProvider>
            <ThemeProvider
              attribute="class"
              defaultTheme="dark"
              enableSystem
              disableTransitionOnChange
            >
              <MotionConfigProvider>
                <LenisProvider>{children}</LenisProvider>
              </MotionConfigProvider>
              <Toaster />
            </ThemeProvider>
          </ThirdwebProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
