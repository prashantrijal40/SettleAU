import type { Metadata } from "next";
import { parseLocation } from "../../../../utils/parseLocation";

// Server layout for listing detail routes. It adds per-listing Open Graph / Twitter
// metadata (title, description, the listing's cover photo) so a shared listing link
// renders a premium preview card — WITHOUT having to convert the (client) detail
// page to a server component. On error it returns nothing and the site-wide
// metadata + branded OG image apply.
const API = process.env.NEXT_PUBLIC_API_URL || "https://api.settleau.com";
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://settleau.com";

/** Map the singular URL type to a human label for the breadcrumb. */
const CATEGORY_LABELS: Record<string, string> = {
  job: "Jobs",
  room: "Rooms",
  item: "Items",
  vehicle: "Vehicles",
  service: "Services",
  event: "Events",
};

/** Build the browse URL for a given category type. */
function categoryBrowseUrl(type: string): string {
  return `${SITE}/marketplace?category=${type}s`;
}

type Params = { type: string; id: string };

export async function generateMetadata(
  { params }: { params: Promise<Params> },
): Promise<Metadata> {
  const { type, id } = await params;
  try {
    // Listing endpoints are the singular URL type pluralised: job→jobs, item→items, …
    const res = await fetch(`${API}/api/${type}s/${encodeURIComponent(id)}/`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return {};
    const l = await res.json();

    const title: string = l?.title || "Listing";
    const plain = String(l?.description || "")
      .replace(/<[^>]*>/g, " ")          // strip HTML tags
      .replace(/&nbsp;/gi, " ")          // decode the common entities so the
      .replace(/&amp;/gi, "&")           // preview text reads as clean prose
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#0*39;|&#x0*27;|&apos;/gi, "'")
      .replace(/\s+/g, " ")
      .trim();
    const description = plain.slice(0, 155) || "View this listing on SettleAU.";

    const rawCover = l?.cover_image ? String(l.cover_image) : "";
    const cover = rawCover
      ? (rawCover.startsWith("http") ? rawCover : `${API}${rawCover}`)
      : undefined;

    return {
      title,
      description,
      openGraph: {
        type: "article",
        title: `${title} · SettleAU`,
        description,
        ...(cover ? { images: [{ url: cover, width: 1200, height: 630, alt: title }] } : {}),
      },
      twitter: {
        card: cover ? "summary_large_image" : "summary",
        title: `${title} · SettleAU`,
        description,
        ...(cover ? { images: [cover] } : {}),
      },
    };
  } catch {
    return {};
  }
}

/**
 * Render JSON-LD BreadcrumbList structured data for search engines.
 * Trail: Home → Category → [State] → [City] → Listing Title
 */
function BreadcrumbJsonLd({ type, id, listing }: { type: string; id: string; listing: Record<string, unknown> | null }) {
  if (!listing) return null;

  const title = String(listing.title || "Listing");
  const catLabel = CATEGORY_LABELS[type] || type;
  const parsed = parseLocation(listing.location as string | undefined);
  const listingUrl = `${SITE}/listing/${type}/${id}`;

  let pos = 1;
  const items: Record<string, unknown>[] = [
    { "@type": "ListItem", position: pos++, name: "Home", item: SITE },
    { "@type": "ListItem", position: pos++, name: catLabel, item: categoryBrowseUrl(type) },
  ];

  if (parsed.state) {
    items.push({
      "@type": "ListItem",
      position: pos++,
      name: parsed.state,
      item: `${categoryBrowseUrl(type)}&location=${encodeURIComponent(parsed.state)}`,
    });
  }

  if (parsed.suburb) {
    items.push({
      "@type": "ListItem",
      position: pos++,
      name: parsed.suburb,
      item: `${categoryBrowseUrl(type)}&location=${encodeURIComponent(parsed.suburb)}`,
    });
  }

  items.push({
    "@type": "ListItem",
    position: pos,
    name: title,
    item: listingUrl,
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}

export default async function ListingLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<Params>;
}) {
  const { type, id } = await params;

  // Best-effort fetch for breadcrumb structured data — errors are silently ignored.
  let listing: Record<string, unknown> | null = null;
  try {
    const res = await fetch(`${API}/api/${type}s/${encodeURIComponent(id)}/`, {
      next: { revalidate: 300 },
    });
    if (res.ok) listing = await res.json();
  } catch { /* noop */ }

  return (
    <>
      <BreadcrumbJsonLd type={type} id={id} listing={listing} />
      {children}
    </>
  );
}
