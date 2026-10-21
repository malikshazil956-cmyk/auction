import React from 'react';
import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  path?: string;
  onClick?: () => void;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items }) => {
  const schemaItems = items.map((item, idx) => ({
    '@type': 'ListItem',
    'position': idx + 1,
    'name': item.label,
    ...(item.path ? { 'item': `${window.location.origin}${item.path.startsWith('/') ? item.path : '/' + item.path}` } : {})
  }));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': schemaItems
  };

  return (
    <nav aria-label="Breadcrumb" className="py-2">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ol className="flex items-center flex-wrap gap-1.5 text-xs text-slate-400 font-mono">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          return (
            <li key={index} className="flex items-center gap-1.5">
              {index > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />}
              {index === 0 && <Home className="w-3.5 h-3.5 text-amber-500 shrink-0 mr-0.5" />}

              {isLast ? (
                <span className="text-slate-200 font-semibold truncate max-w-xs sm:max-w-md" aria-current="page">
                  {item.label}
                </span>
              ) : item.onClick ? (
                <button
                  onClick={item.onClick}
                  className="hover:text-amber-400 transition-colors underline-offset-4 hover:underline"
                >
                  {item.label}
                </button>
              ) : item.path ? (
                <a
                  href={item.path}
                  onClick={(e) => {
                    if (item.onClick) {
                      e.preventDefault();
                      item.onClick();
                    }
                  }}
                  className="hover:text-amber-400 transition-colors"
                >
                  {item.label}
                </a>
              ) : (
                <span>{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
