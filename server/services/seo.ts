import { queryOne } from '../db/index';

export interface SeoData {
  title: string;
  description: string;
  keywords?: string;
  canonicalUrl: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogType?: string;
  twitterCard?: string;
  jsonLd?: Record<string, any> | Array<Record<string, any>>;
  hreflangs?: Array<{ lang: string; href: string }>;
}

export async function getLotSeoData(lotId: string, baseUrl: string, lang = 'en'): Promise<SeoData | null> {
  try {
    const lot = await queryOne<any>('SELECT * FROM auction_lots WHERE id = ?', [lotId]);
    if (!lot) return null;

    let photos: string[] = [];
    try {
      photos = JSON.parse(lot.photos_json || '[]');
    } catch {
      photos = [];
    }

    const title = lang === 'ja'
      ? `${lot.year}年 ${lot.make} ${lot.model} (出品番号 #${lot.lot_number}, 評価点 Grade ${lot.grade}) | 日本中古車オークション`
      : lang === 'es'
      ? `${lot.year} ${lot.make} ${lot.model} (Lote #${lot.lot_number}, Grado ${lot.grade}) | Subastas de Autos en Japón`
      : lang === 'ru'
      ? `${lot.year} ${lot.make} ${lot.model} (Лот #${lot.lot_number}, Оценка ${lot.grade}) | Японский Автоаукцион`
      : `${lot.year} ${lot.make} ${lot.model} (Lot #${lot.lot_number}, Grade ${lot.grade}) | Japan Auto Auction`;

    const description = `Inspect this ${lot.year} ${lot.make} ${lot.model} (Chassis ${lot.chassis_code}) with ${lot.mileage_km.toLocaleString()} km and Grade ${lot.grade} at ${lot.auction_house}. Direct Japanese auction bidding, inspection report, and landed export cost.`;
    const keywords = `${lot.make}, ${lot.model}, ${lot.year} ${lot.make} ${lot.model}, JDM export, Lot ${lot.lot_number}, ${lot.chassis_code}, ${lot.auction_house}, Japanese vehicle auction`;
    const canonicalUrl = `${baseUrl}/lot/${lot.id}`;
    const ogImage = photos[0] || `${baseUrl}/api/og/lot/${lot.id}`;

    const hreflangs = [
      { lang: 'en', href: `${baseUrl}/lot/${lot.id}` },
      { lang: 'ja', href: `${baseUrl}/lot/${lot.id}?lang=ja` },
      { lang: 'es', href: `${baseUrl}/lot/${lot.id}?lang=es` },
      { lang: 'ru', href: `${baseUrl}/lot/${lot.id}?lang=ru` },
      { lang: 'x-default', href: `${baseUrl}/lot/${lot.id}` }
    ];

    const vehicleSchema: Record<string, any> = {
      '@context': 'https://schema.org',
      '@type': ['Vehicle', 'Product'],
      'name': `${lot.year} ${lot.make} ${lot.model}`,
      'description': description,
      'image': photos,
      'brand': {
        '@type': 'Brand',
        'name': lot.make
      },
      'model': lot.model,
      'modelDate': String(lot.year),
      'vehicleIdentificationNumber': lot.chassis_code,
      'mileageFromOdometer': {
        '@type': 'QuantitativeValue',
        'value': lot.mileage_km,
        'unitCode': 'KMT'
      },
      'vehicleConfiguration': lot.transmission,
      'vehicleEngine': {
        '@type': 'EngineSpecification',
        'engineDisplacement': {
          '@type': 'QuantitativeValue',
          'value': lot.engine_cc,
          'unitCode': 'CMQ'
        }
      },
      'offers': {
        '@type': 'Offer',
        'price': lot.starting_price_jpy,
        'priceCurrency': 'JPY',
        'availability': lot.status === 'active' ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        'itemCondition': 'https://schema.org/UsedCondition',
        'priceValidUntil': lot.auction_date
      }
    };

    const breadcrumbSchema: Record<string, any> = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      'itemListElement': [
        {
          '@type': 'ListItem',
          'position': 1,
          'name': 'Home',
          'item': `${baseUrl}/`
        },
        {
          '@type': 'ListItem',
          'position': 2,
          'name': 'Inventory',
          'item': `${baseUrl}/inventory`
        },
        {
          '@type': 'ListItem',
          'position': 3,
          'name': `${lot.year} ${lot.make} ${lot.model}`,
          'item': canonicalUrl
        }
      ]
    };

    return {
      title,
      description,
      keywords,
      canonicalUrl,
      ogTitle: title,
      ogDescription: description,
      ogImage,
      ogType: 'product',
      twitterCard: 'summary_large_image',
      jsonLd: [vehicleSchema, breadcrumbSchema],
      hreflangs
    };
  } catch (err) {
    console.error('Error constructing lot SEO data:', err);
    return null;
  }
}

export function getInventorySeoData(baseUrl: string): SeoData {
  const title = 'Japanese Auto Auction Live Inventory & Bidding | Overseas Vehicle Export';
  const description = 'Browse live vehicle inventory from Japan auto auctions (USS, TAA, HAA, JU, CAA, MIRIVE). Official inspector grades, translated condition reports, FOB/CIF cost calculator, and worldwide shipping.';
  const keywords = 'Japanese auto auction, JDM cars for sale, export car from Japan, USS auction live, Tokyo car exporter, JDM import, buy Japanese vehicles';
  const canonicalUrl = `${baseUrl}/inventory`;

  const hreflangs = [
    { lang: 'en', href: `${baseUrl}/inventory` },
    { lang: 'ja', href: `${baseUrl}/inventory?lang=ja` },
    { lang: 'es', href: `${baseUrl}/inventory?lang=es` },
    { lang: 'ru', href: `${baseUrl}/inventory?lang=ru` },
    { lang: 'x-default', href: `${baseUrl}/inventory` }
  ];

  const breadcrumbSchema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': [
      {
        '@type': 'ListItem',
        'position': 1,
        'name': 'Home',
        'item': `${baseUrl}/`
      },
      {
        '@type': 'ListItem',
        'position': 2,
        'name': 'Live Auction Inventory',
        'item': canonicalUrl
      }
    ]
  };

  const searchActionSchema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    'url': baseUrl,
    'name': 'Japan Auto Auction B2B Portal',
    'potentialAction': {
      '@type': 'SearchAction',
      'target': `${baseUrl}/inventory?search={search_term_string}`,
      'query-input': 'required name=search_term_string'
    }
  };

  return {
    title,
    description,
    keywords,
    canonicalUrl,
    ogTitle: title,
    ogDescription: description,
    ogType: 'website',
    twitterCard: 'summary_large_image',
    jsonLd: [breadcrumbSchema, searchActionSchema],
    hreflangs
  };
}

export function getCalculatorSeoData(baseUrl: string): SeoData {
  const title = 'Japanese Vehicle Export Landed Cost Calculator | Japan Auto Auction';
  const description = 'Calculate complete FOB and CIF landed export costs for Japanese auction vehicles. Itemized Breakdown including auction house fee, inland transport, customs deregistration, and Ro-Ro / container freight.';
  const keywords = 'Japanese car export cost calculator, JDM landed cost calculator, FOB Japan car shipping, JDM shipping cost calculator, Yokohama port export fees';
  const canonicalUrl = `${baseUrl}/calculator`;

  const hreflangs = [
    { lang: 'en', href: `${baseUrl}/calculator` },
    { lang: 'ja', href: `${baseUrl}/calculator?lang=ja` },
    { lang: 'es', href: `${baseUrl}/calculator?lang=es` },
    { lang: 'ru', href: `${baseUrl}/calculator?lang=ru` },
    { lang: 'x-default', href: `${baseUrl}/calculator` }
  ];

  const breadcrumbSchema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': [
      {
        '@type': 'ListItem',
        'position': 1,
        'name': 'Home',
        'item': `${baseUrl}/`
      },
      {
        '@type': 'ListItem',
        'position': 2,
        'name': 'Landed Cost Calculator',
        'item': canonicalUrl
      }
    ]
  };

  return {
    title,
    description,
    keywords,
    canonicalUrl,
    ogTitle: title,
    ogDescription: description,
    ogType: 'website',
    twitterCard: 'summary_large_image',
    jsonLd: [breadcrumbSchema],
    hreflangs
  };
}

export function getDefaultSeoData(baseUrl: string): SeoData {
  const title = 'Japan Auto Auction B2B Portal | Direct Vehicle Bidding & Export';
  const description = 'Secure, licensed B2B vehicle auction bidding and export management portal for overseas dealers and importers. Direct access to USS, TAA, HAA, and JU auctions across Japan.';
  const keywords = 'Japan auto auction portal, B2B Japanese vehicle export, JDM dealer access, Japanese car exporter, Tokyo auto auction';
  const canonicalUrl = `${baseUrl}/`;

  const hreflangs = [
    { lang: 'en', href: `${baseUrl}/` },
    { lang: 'ja', href: `${baseUrl}/?lang=ja` },
    { lang: 'es', href: `${baseUrl}/?lang=es` },
    { lang: 'ru', href: `${baseUrl}/?lang=ru` },
    { lang: 'x-default', href: `${baseUrl}/` }
  ];

  const orgSchema: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'AutoDealer',
    'name': 'Japan Auto Auction B2B Portal',
    'url': baseUrl,
    'logo': `${baseUrl}/favicon.ico`,
    'description': description,
    'address': {
      '@type': 'PostalAddress',
      'addressLocality': 'Tokyo',
      'addressCountry': 'JP'
    },
    'areaServed': 'Worldwide'
  };

  return {
    title,
    description,
    keywords,
    canonicalUrl,
    ogTitle: title,
    ogDescription: description,
    ogType: 'website',
    twitterCard: 'summary_large_image',
    jsonLd: [orgSchema],
    hreflangs
  };
}

export function injectSeoIntoHtml(htmlTemplate: string, seo: SeoData): string {
  let html = htmlTemplate;

  // Replace Title
  if (html.includes('<title>')) {
    html = html.replace(/<title>.*?<\/title>/s, `<title>${escapeXml(seo.title)}</title>`);
  } else {
    html = html.replace('</head>', `<title>${escapeXml(seo.title)}</title></head>`);
  }

  // Helper for meta tags
  const setMetaName = (name: string, content: string) => {
    const regex = new RegExp(`<meta\\s+name="${name}"\\s+content=".*?"\\s*\\/?>`, 'i');
    const tag = `<meta name="${name}" content="${escapeXml(content)}" />`;
    if (regex.test(html)) {
      html = html.replace(regex, tag);
    } else {
      html = html.replace('</head>', `${tag}\n</head>`);
    }
  };

  const setMetaProperty = (property: string, content: string) => {
    const regex = new RegExp(`<meta\\s+property="${property}"\\s+content=".*?"\\s*\\/?>`, 'i');
    const tag = `<meta property="${property}" content="${escapeXml(content)}" />`;
    if (regex.test(html)) {
      html = html.replace(regex, tag);
    } else {
      html = html.replace('</head>', `${tag}\n</head>`);
    }
  };

  // Replace description
  setMetaName('description', seo.description);

  // Replace keywords if present
  if (seo.keywords) {
    setMetaName('keywords', seo.keywords);
  }

  // Set OpenGraph
  setMetaProperty('og:title', seo.ogTitle || seo.title);
  setMetaProperty('og:description', seo.ogDescription || seo.description);
  setMetaProperty('og:type', seo.ogType || 'website');
  setMetaProperty('og:url', seo.canonicalUrl);

  if (seo.ogImage) {
    setMetaProperty('og:image', seo.ogImage);
  }

  // Set Twitter Card
  setMetaName('twitter:card', seo.twitterCard || 'summary_large_image');
  setMetaName('twitter:title', seo.ogTitle || seo.title);
  setMetaName('twitter:description', seo.ogDescription || seo.description);
  if (seo.ogImage) {
    setMetaName('twitter:image', seo.ogImage);
  }

  // Set Canonical
  const canonicalRegex = /<link\s+rel="canonical"\s+href=".*?"\s*\/?>/i;
  const canonicalTag = `<link rel="canonical" href="${escapeXml(seo.canonicalUrl)}" />`;
  if (canonicalRegex.test(html)) {
    html = html.replace(canonicalRegex, canonicalTag);
  } else {
    html = html.replace('</head>', `${canonicalTag}\n</head>`);
  }

  // Set hreflang alternate links
  if (seo.hreflangs && seo.hreflangs.length > 0) {
    // Clean old hreflangs
    html = html.replace(/<link\s+rel="alternate"\s+hreflang=".*?"\s+href=".*?"\s*\/?>/gi, '');
    const hreflangTags = seo.hreflangs
      .map((item) => `<link rel="alternate" hreflang="${item.lang}" href="${escapeXml(item.href)}" />`)
      .join('\n');
    html = html.replace('</head>', `${hreflangTags}\n</head>`);
  }

  // Inject JSON-LD Structured Data
  if (seo.jsonLd) {
    const jsonLdString = JSON.stringify(seo.jsonLd);
    const scriptTag = `<script id="server-json-ld" type="application/ld+json">${jsonLdString}</script>`;
    html = html.replace(/<script id="server-json-ld".*?<\/script>/s, '');
    html = html.replace('</head>', `${scriptTag}\n</head>`);
  }

  return html;
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
