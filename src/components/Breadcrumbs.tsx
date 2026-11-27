import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-[#9ea0a6]">
      <Link to="/" className="hover:text-[#e2b714]">
        Home
      </Link>
      {items.map((item, idx) => (
        <Fragment key={`${item.label}-${idx}`}>
          <ChevronRight className="h-3.5 w-3.5 text-[#646669]" aria-hidden="true" />
          {item.to && idx < items.length - 1 ? (
            <Link to={item.to} className="hover:text-[#e2b714]">
              {item.label}
            </Link>
          ) : (
            <span className="text-[#d1d0c5]" aria-current="page">
              {item.label}
            </span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
