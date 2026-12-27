import type { Metadata, Viewport } from "next";
import "./globals.css";

import PwaRegistrar from '@/components/PwaRegistrar';
import {
  siteUrl,
  seoTitle,
  seoDescription,
  seoKeywords,
  ogDescription,
  ogSiteName,
  twitterTitle,
  ogImage,
  jsonLd,
} from '@/lib/seo';

export const metadata: Metadata = {
  title: seoTitle,
  description: seoDescription,
  keywords: seoKeywords,
  authors: [{ name: "Nischal Bhandari" }],
  creator: "Nischal Bhandari",
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    title: seoTitle,
    description: ogDescription,
    siteName: ogSiteName,
    images: [
      {
        url: ogImage,
        width: 1200,
        height: 630,
        alt: seoTitle,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: twitterTitle,
    description: ogDescription,
    images: [ogImage],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="bg-black overflow-hidden touch-none">
        <PwaRegistrar />
        {children}
      </body>
    </html>
  );
}
