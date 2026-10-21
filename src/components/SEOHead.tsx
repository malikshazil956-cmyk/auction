import React, { useEffect } from 'react';

export interface SEOHeadProps {
  title: string;
  description: string;
  keywords?: string;
  canonicalPath?: string;
  ogImage?: string;
  ogType?: string;
  jsonLd?: Record<string, any> | Array<Record<string, any>>;
}

export const SEOHead: React.FC<SEOHeadProps> = ({
  title,
  description,
  keywords,
  canonicalPath,
  ogImage,
  ogType = 'website',
  jsonLd
}) => {
  useEffect(() => {
    // 1. Title
    document.title = title;

    // Helper to update meta tag by name
    const setMetaName = (name: string, content: string) => {
      let tag = document.querySelector(`meta[name="${name}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('name', name);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    // Helper to update meta tag by property
    const setMetaProperty = (property: string, content: string) => {
      let tag = document.querySelector(`meta[property="${property}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('property', property);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    // 2. Description & Keywords
    setMetaName('description', description);
    if (keywords) {
      setMetaName('keywords', keywords);
    }

    // 3. Canonical URL
    const fullCanonicalUrl = canonicalPath
      ? `${window.location.origin}${canonicalPath.startsWith('/') ? canonicalPath : '/' + canonicalPath}`
      : window.location.href.split('?')[0];

    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', fullCanonicalUrl);

    // 4. Hreflang Alternates
    const langs = ['en', 'ja', 'es', 'ru', 'x-default'];
    langs.forEach((lang) => {
      let tag = document.querySelector(`link[rel="alternate"][hreflang="${lang}"]`) as HTMLLinkElement | null;
      if (!tag) {
        tag = document.createElement('link');
        tag.setAttribute('rel', 'alternate');
        tag.setAttribute('hreflang', lang);
        document.head.appendChild(tag);
      }
      const href = lang === 'en' || lang === 'x-default' ? fullCanonicalUrl : `${fullCanonicalUrl}?lang=${lang}`;
      tag.setAttribute('href', href);
    });

    // 5. OpenGraph
    setMetaProperty('og:title', title);
    setMetaProperty('og:description', description);
    setMetaProperty('og:type', ogType);
    setMetaProperty('og:url', fullCanonicalUrl);
    if (ogImage) {
      setMetaProperty('og:image', ogImage);
    }

    // 6. Twitter
    setMetaName('twitter:card', ogImage ? 'summary_large_image' : 'summary');
    setMetaName('twitter:title', title);
    setMetaName('twitter:description', description);
    if (ogImage) {
      setMetaName('twitter:image', ogImage);
    }

    // 7. JSON-LD Structured Data
    let scriptTag = document.getElementById('client-json-ld') as HTMLScriptElement | null;
    if (jsonLd) {
      if (!scriptTag) {
        scriptTag = document.createElement('script');
        scriptTag.id = 'client-json-ld';
        scriptTag.type = 'application/ld+json';
        document.head.appendChild(scriptTag);
      }
      scriptTag.textContent = JSON.stringify(jsonLd);
    } else if (scriptTag) {
      scriptTag.remove();
    }
  }, [title, description, keywords, canonicalPath, ogImage, ogType, jsonLd]);

  return null;
};
