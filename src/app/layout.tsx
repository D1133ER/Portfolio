import type { Metadata, Viewport } from "next";
import "./globals.css";

import PwaRegistrar from '@/components/PwaRegistrar';
import { profile } from '@/data/portfolio';

const siteUrl = profile.siteUrl;

export const metadata: Metadata = {
  title: "Nischal Bhandari — Full Stack Developer & IT Professional",
  description:
    "Windows XP themed portfolio of Nischal Bhandari — Full Stack Developer & IT Professional with 3+ years of experience in JavaScript, Angular, Python, Node.js and more.",
  keywords: [
    "Nischal Bhandari",
    "Full Stack Developer",
    "IT Professional",
    "Portfolio",
    "JavaScript",
    "Angular",
    "React",
    "Node.js",
    "Python",
  ],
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
    title: "Nischal Bhandari — Full Stack Developer & IT Professional",
    description:
      "Windows XP themed portfolio of Nischal Bhandari — Full Stack Developer & IT Professional.",
    siteName: "Nischal Bhandari Portfolio",
    images: [
      {
        url: `${siteUrl}/api/og`,
        width: 1200,
        height: 630,
        alt: "Nischal Bhandari — Full Stack Developer & IT Professional",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nischal Bhandari — Full Stack Developer",
    description:
      "Windows XP themed portfolio of Nischal Bhandari — Full Stack Developer & IT Professional.",
    images: [`${siteUrl}/api/og`],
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

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: "Full Stack Developer & IT Professional",
  url: siteUrl,
  email: profile.email,
  sameAs: [profile.github, profile.linkedin],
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
