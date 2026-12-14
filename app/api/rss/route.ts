import dns from "node:dns/promises";
import net from "node:net";
import { NextRequest, NextResponse } from "next/server";
import Parser from "rss-parser";
import { getSessionUser } from "@/lib/serverAuth";

export interface RssArticle {
  id: string;
  title: string;
  link: string;
  source: string;
  pubDate: string;
  snippet: string;
  niche: string;
  tier: "free" | "premium";
  lang: "id" | "en";
}

const parser = new Parser({
  timeout: 7000,
  headers: {
    "User-Agent": "KARYA-Freelancer-Toolbox/1.0 (+RSS Reader)",
    Accept: "application/rss+xml, application/xml, text/xml, */*",
  },
});

type FeedSource = { name: string; url: string; isGoogleNews?: boolean };

const ID_FREE_FEEDS: Record<string, FeedSource[]> = {
  tech: [
    {
      name: "Tren Tech ID",
      url: "https://news.google.com/rss/search?q=teknologi+developer+pemrograman+software&hl=id&gl=ID&ceid=ID:id",
      isGoogleNews: true,
    },
  ],
  design: [
    {
      name: "Tren Desain ID",
      url: "https://news.google.com/rss/search?q=desain+digital+figma+UI+UX+branding&hl=id&gl=ID&ceid=ID:id",
      isGoogleNews: true,
    },
  ],
  marketing: [
    {
      name: "Tren Marketing ID",
      url: "https://news.google.com/rss/search?q=digital+marketing+SEO+media+sosial+bisnis&hl=id&gl=ID&ceid=ID:id",
      isGoogleNews: true,
    },
  ],
  content: [
    {
      name: "Tren AI & Kreatif ID",
      url: "https://news.google.com/rss/search?q=kecerdasan+buatan+AI+konten+kreator+freelancer&hl=id&gl=ID&ceid=ID:id",
      isGoogleNews: true,
    },
  ],
};

const ID_PREMIUM_EXTRA_FEEDS: Record<string, FeedSource[]> = {
  tech: [
    { name: "CNN Indonesia Teknologi", url: "https://www.cnnindonesia.com/teknologi/rss" },
    { name: "Detik Inet", url: "https://inet.detik.com/rss" },
  ],
  design: [
    { name: "CNN Indonesia Teknologi", url: "https://www.cnnindonesia.com/teknologi/rss" },
    { name: "CNBC Indonesia Tech", url: "https://www.cnbcindonesia.com/tech/rss" },
  ],
  marketing: [
    { name: "CNBC Indonesia Tech", url: "https://www.cnbcindonesia.com/tech/rss" },
    { name: "Detik Inet", url: "https://inet.detik.com/rss" },
  ],
  content: [
    {
      name: "Produktivitas AI ID",
      url: "https://news.google.com/rss/search?q=tren+AI+generatif+produktivitas+kerja+digital&hl=id&gl=ID&ceid=ID:id",
      isGoogleNews: true,
    },
    { name: "CNBC Indonesia Tech", url: "https://www.cnbcindonesia.com/tech/rss" },
  ],
};

const EN_FREE_FEEDS: Record<string, FeedSource[]> = {
  tech: [{ name: "DEV Community", url: "https://dev.to/feed" }],
  design: [{ name: "UX Collective", url: "https://uxdesign.cc/feed" }],
  marketing: [
    {
      name: "Search Engine Journal",
      url: "https://www.searchenginejournal.com/feed/",
    },
  ],
  content: [{ name: "Copyblogger", url: "https://copyblogger.com/feed/" }],
};

const EN_PREMIUM_EXTRA_FEEDS: Record<string, FeedSource[]> = {
  tech: [
    { name: "Hacker News", url: "https://hnrss.org/frontpage?count=10" },
    { name: "Smashing Magazine", url: "https://www.smashingmagazine.com/feed/" },
    { name: "GitHub Blog", url: "https://github.blog/feed/" },
  ],
  design: [
    { name: "A List Apart", url: "https://alistapart.com/main/feed/" },
    { name: "Smashing Magazine", url: "https://www.smashingmagazine.com/feed/" },
  ],
  marketing: [
    { name: "HubSpot Marketing", url: "https://blog.hubspot.com/marketing/rss.xml" },
    {
      name: "Content Marketing Inst.",
      url: "https://contentmarketinginstitute.com/feed/",
    },
  ],
  content: [
    {
      name: "The Verge AI",
      url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
    },
    { name: "MIT Tech Review", url: "https://www.technologyreview.com/feed/" },
  ],
};

const feedCache = new Map<string, { expiresAt: number; articles: RssArticle[] }>();

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 190);
}

function splitGoogleNewsTitle(rawTitle: string, fallbackSource: string): {
  title: string;
  source: string;
} {
  const cleaned = rawTitle.trim();
  const lastDash = cleaned.lastIndexOf(" - ");
  if (lastDash > 16) {
    const title = cleaned.slice(0, lastDash).trim();
    const source = cleaned.slice(lastDash + 3).trim();
    if (source.length > 1 && source.length <= 40) {
      return { title, source };
    }
  }
  return { title: cleaned, source: fallbackSource };
}

function isPrivateIp(ip: string): boolean {
  const clean = ip.toLowerCase().replace(/^::ffff:/, "");
  if (net.isIPv4(clean)) {
    const parts = clean.split(".").map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(clean)) {
    if (
      clean === "::" ||
      clean === "::1" ||
      clean.startsWith("fc") ||
      clean.startsWith("fd") ||
      clean.startsWith("fe8") ||
      clean.startsWith("fe9") ||
      clean.startsWith("fea") ||
      clean.startsWith("feb")
    ) {
      return true;
    }
    return false;
  }
  return true;
}

async function isSafePublicUrl(rawUrl: string): Promise<boolean> {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    if (parsed.port && parsed.port !== "443") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === "localhost" ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return false;
    }
    if (net.isIP(host)) {
      return !isPrivateIp(host);
    }
    const resolved = await dns.lookup(host, { all: true });
    if (!resolved.length) return false;
    return resolved.every((entry) => !isPrivateIp(entry.address));
  } catch {
    return false;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const niche = (searchParams.get("niche") || "tech").toLowerCase();
  const requestedTier: "free" | "premium" =
    searchParams.get("tier") === "premium" ? "premium" : "free";
  const sessionUser = await getSessionUser().catch(() => null);
  const tier: "free" | "premium" =
    requestedTier === "premium" && sessionUser?.plan === "premium"
      ? "premium"
      : "free";
  const lang: "id" | "en" = searchParams.get("lang") === "en" ? "en" : "id";
  const customUrl = searchParams.get("customUrl")?.trim() || "";
  const forceRefresh = searchParams.get("refresh") === "1";

  if (customUrl && tier !== "premium") {
    return NextResponse.json(
      { error: "Sumber RSS kustom hanya tersedia untuk akun Paket Premium." },
      { status: 403 }
    );
  }

  const cacheTtlMs = tier === "premium" ? 2 * 60 * 1000 : 15 * 60 * 1000;
  const cacheKey = customUrl
    ? `custom:${customUrl}`
    : `niche:${niche}:tier:${tier}:lang:${lang}`;
  const cached = feedCache.get(cacheKey);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return NextResponse.json({
      niche,
      tier,
      lang,
      cached: true,
      articles: cached.articles,
    });
  }

  let targets: FeedSource[] = [];

  if (customUrl) {
    if (!(await isSafePublicUrl(customUrl))) {
      return NextResponse.json(
        {
          error:
            "URL RSS tidak valid atau tidak diizinkan. Gunakan tautan https:// publik.",
        },
        { status: 400 }
      );
    }
    targets = [
      {
        name: new URL(customUrl).hostname.replace(/^www\./, ""),
        url: customUrl,
      },
    ];
  } else if (lang === "id") {
    const base = ID_FREE_FEEDS[niche] || ID_FREE_FEEDS.tech;
    const extra =
      tier === "premium" ? ID_PREMIUM_EXTRA_FEEDS[niche] || [] : [];
    targets = [...base, ...extra];
  } else {
    const base = EN_FREE_FEEDS[niche] || EN_FREE_FEEDS.tech;
    const extra =
      tier === "premium" ? EN_PREMIUM_EXTRA_FEEDS[niche] || [] : [];
    targets = [...base, ...extra];
  }

  const maxPerSource = tier === "premium" ? 6 : 6;

  const results = await Promise.allSettled(
    targets.map(async (source) => {
      const feed = await parser.parseURL(source.url);
      return (feed.items || []).slice(0, maxPerSource).map((item, idx): RssArticle => {
        const rawTitle = (item.title || "Artikel tanpa judul").trim();
        const parsedTitle = source.isGoogleNews
          ? splitGoogleNewsTitle(rawTitle, source.name)
          : {
              title: rawTitle,
              source: feed.title ? feed.title.slice(0, 34) : source.name,
            };

        const rawSnippet = stripHtml(item.contentSnippet || item.content || "");
        const cleanSnippet = source.isGoogleNews ? "" : rawSnippet;

        return {
          id: `${source.name}-${idx}-${item.guid || item.link || rawTitle}`,
          title: parsedTitle.title,
          link: item.link || source.url,
          source: parsedTitle.source,
          pubDate: item.isoDate || item.pubDate || new Date().toISOString(),
          snippet: cleanSnippet,
          niche: customUrl ? "custom" : niche,
          tier,
          lang,
        };
      });
    })
  );

  const articles: RssArticle[] = [];
  for (const res of results) {
    if (res.status === "fulfilled") {
      articles.push(...res.value);
    }
  }

  if (articles.length === 0) {
    return NextResponse.json(
      {
        error:
          "Gagal memuat sumber RSS saat ini. Periksa koneksi internet Anda atau coba muat ulang.",
        articles: [],
      },
      { status: 502 }
    );
  }

  articles.sort(
    (a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime()
  );

  const limit = tier === "premium" ? 18 : 6;
  const trimmed = articles.slice(0, limit);
  feedCache.set(cacheKey, {
    expiresAt: Date.now() + cacheTtlMs,
    articles: trimmed,
  });

  return NextResponse.json({
    niche,
    tier,
    lang,
    cached: false,
    articles: trimmed,
  });
}
