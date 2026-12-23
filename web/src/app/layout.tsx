import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { PhoneBar } from "@/components/phone-bar";
import { Preloader } from "@/components/preloader";
import { SceneRoot } from "@/components/scene/scene-root";
import { SylvaBackground } from "@/components/scene/sylva-background";
import { SiteNav } from "@/components/site-nav";
import { SmoothScroll } from "@/components/smooth-scroll";
import { site } from "@/content/site";
import "./globals.css";

// One family, two widths: the width axis carries the wide display voice.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-archivo",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | Home builders in Thrissur`,
    template: `%s | ${site.name}`,
  },
  description:
    "One team designs your house in 3D, builds the structure and fits the interiors. Homes and fit-outs around Chalakudy, Koratty, Muringoor, Kaipamangalam and Thrissur.",
  applicationName: site.shortName,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "en_IN",
    title: `${site.name} | Home builders in Thrissur`,
    description:
      "One team designs your house in 3D, builds the structure and fits the interiors, around Chalakudy, Koratty, Muringoor, Kaipamangalam and Thrissur.",
  },
};

// LocalBusiness data for search engines. Only confirmed facts go in: there is no
// street address or opening hours yet (TODO(client)), so those fields are absent.
const structuredData = {
  "@context": "https://schema.org",
  "@type": "GeneralContractor",
  name: site.name,
  url: site.url,
  image: `${site.url}/opengraph-image.jpg`,
  logo: `${site.url}/brand/lockup.png`,
  telephone: site.phones.map((phone) => phone.tel),
  email: site.email ?? undefined,
  areaServed: site.towns.map((town) => ({ "@type": "City", name: town })),
  address: { "@type": "PostalAddress", addressRegion: "Kerala", addressCountry: "IN" },
  knowsAbout: [
    "House construction",
    "Interior design",
    "Modular kitchens",
    "Staircases",
    "Gypsum ceilings",
    "Renovation",
    "Commercial fit-outs",
  ],
};

export const viewport: Viewport = {
  themeColor: "#060f13",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <a className="skip-link" href="#content">
          Skip to content
        </a>
        <SmoothScroll />
        <Preloader />
        <SylvaBackground />
        <SceneRoot />
        <SiteNav />
        {/* Everything that scrolls. Fixed things (canvas, nav, phone bar) stay outside it. */}
        <div id="smooth-wrapper">
          <div id="smooth-content">{children}</div>
        </div>
        <PhoneBar />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      </body>
    </html>
  );
}
