import Link from "next/link";
import { ImageReveal, LineReveal } from "@/components/motion";
import { buttonClassName } from "@/components/ui/button";
import { CITY_IMAGES, MARKETING_IMAGES, unsplash, type PlaceholderImage } from "@/lib/images";

export function cityImage(slug: string): PlaceholderImage {
  return CITY_IMAGES[slug] ?? MARKETING_IMAGES.building;
}

/**
 * Split hero for city and university pages: headline and actions on the
 * left, a clip-revealed photo on the right. Space is reserved so nothing
 * shifts while the photo reveals.
 */
export function CityHero({
  eyebrow,
  titleLines,
  description,
  image,
  searchHref,
  searchLabel,
  breadcrumb,
}: {
  eyebrow: string;
  titleLines: string[];
  description: string;
  image: PlaceholderImage;
  searchHref: string;
  searchLabel: string;
  breadcrumb: { href: string; label: string }[];
}) {
  return (
    <section className="container-site pt-8 pb-16 md:pt-10 md:pb-24">
      <nav aria-label="Breadcrumb" className="text-caption text-muted">
        <ol className="flex flex-wrap items-center gap-2">
          {breadcrumb.map((b, i) => (
            <li key={b.href} className="flex items-center gap-2">
              {i > 0 ? <span aria-hidden="true">/</span> : null}
              <Link href={b.href as "/"} className="underline-offset-4 hover:underline">
                {b.label}
              </Link>
            </li>
          ))}
        </ol>
      </nav>
      <div className="mt-10 grid items-end gap-10 md:grid-cols-12 md:gap-12">
        <div className="md:col-span-6">
          <p className="eyebrow">{eyebrow}</p>
          <LineReveal
            as="h1"
            immediate
            lines={titleLines}
            className="mt-4 font-display text-display-xl"
          />
          <p className="mt-6 max-w-xl text-lead text-muted">{description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={searchHref as "/search"} className={buttonClassName("primary", "lg")}>
              {searchLabel}
            </Link>
            <Link href="/host" className={buttonClassName("secondary", "lg")}>
              List your place
            </Link>
          </div>
        </div>
        <div className="md:col-span-6">
          <ImageReveal
            src={unsplash(image.id, { w: 1800 })}
            alt={image.alt}
            sizes="(min-width: 768px) 50vw, 100vw"
            wrapperClassName="aspect-[4/3] rounded-sm"
            direction="right"
            immediate
            priority
          />
        </div>
      </div>
    </section>
  );
}
