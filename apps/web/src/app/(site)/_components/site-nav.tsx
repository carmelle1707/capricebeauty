'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isActivePath, SITE_NAV } from '@/lib/site';

/** Liens de l'en-tête (ordinateur) : le lien de la page courante est souligné. */
export function SiteNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigation principale" className="hidden lg:block">
      <ul className="flex items-center gap-7 whitespace-nowrap xl:gap-11">
        {SITE_NAV.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={isActivePath(pathname, item.href) ? 'page' : undefined}
              className="relative block py-2 text-[15px] text-cocoa transition-colors after:absolute after:inset-x-0 after:bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-ink after:transition-transform after:duration-300 after:ease-out-soft hover:text-ink hover:after:scale-x-100 aria-[current=page]:text-ink aria-[current=page]:after:scale-x-100"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
