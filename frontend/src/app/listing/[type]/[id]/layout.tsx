import type { Metadata } from "next";

// Server layout for listing detail routes. It adds per-listing Open Graph / Twitter
// metadata (title, description, the listing's cover photo) so a shared listing link
// renders a premium preview card — WITHOUT having to convert the (client) detail
// page to a server component. On error it returns nothing and the site-wide
// metadata + branded OG image apply.
const API = process.env.NEXT_PUBLIC_API_URL || "https://api.settleau.com";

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

export default function ListingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
