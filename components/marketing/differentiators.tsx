import { ClipReveal, ImageReveal, LineReveal } from "@/components/motion";
import { MARKETING_IMAGES, unsplash } from "@/lib/images";
import { cn } from "@/lib/utils";

type Block = {
  index: string;
  eyebrow: string;
  lines: string[];
  body: string;
  fact: string;
  image: { id: string; alt: string };
};

const BLOCKS: Block[] = [
  {
    index: "01",
    eyebrow: "Payment protection",
    lines: ["Your deposit waits", "until you have the keys."],
    body: "You pay the deposit and first month through Lilypad. We hold it until you confirm you have moved in, or 48 hours pass with no dispute. Then it goes to the host. Later months are collected automatically, so nobody chases a Venmo.",
    fact: "Platform fee: 6% of rent, charged to the tenant and shown before you pay.",
    image: MARKETING_IMAGES.protection,
  },
  {
    index: "02",
    eyebrow: "Verified interns",
    lines: ["Hosts see a company,", "not a stranger."],
    body: "Interns verify with an employer invite or an offer letter. Employers can sign up their whole intern class, fund a housing stipend straight into Lilypad, and watch placement progress in aggregate without seeing anyone's address.",
    fact: "Employers see counts by status. Never names, addresses, or payment details.",
    image: MARKETING_IMAGES.employers,
  },
  {
    index: "03",
    eyebrow: "Ponds",
    lines: ["Most places have three", "bedrooms. You need one."],
    body: "A pond is a small group of interns matched on dates, budget, commute, company, and how they actually live: sleep schedule, cleanliness, guests, smoking. The pond reserves a whole unit together and each person pays their share through Lilypad.",
    fact: "Matches are explained. You see why someone fits, not their raw answers.",
    image: MARKETING_IMAGES.ponds,
  },
];

/**
 * The three differentiators as editorial rows: big serif headline, plain
 * paragraph, one photo. No icon grid.
 */
export function Differentiators() {
  return (
    <section className="container-site py-24 md:py-32" aria-labelledby="differentiators-heading">
      <div className="max-w-2xl">
        <p className="eyebrow">What a listing board cannot do</p>
        <LineReveal
          as="h2"
          lines={["SubLeaps shows you a room.", "Lilypad gets you into it."]}
          className="mt-4 font-display text-display-lg"
        />
      </div>
      <h2 id="differentiators-heading" className="sr-only">
        Three things Lilypad does that a listing board does not
      </h2>

      <div className="mt-20 flex flex-col gap-24 md:gap-32">
        {BLOCKS.map((b, i) => (
          <article
            key={b.index}
            className={cn(
              "grid items-center gap-10 md:grid-cols-12 md:gap-16",
              i % 2 === 1 && "md:[&>*:first-child]:order-2",
            )}
          >
            <div className="md:col-span-6">
              <ImageReveal
                src={unsplash(b.image.id, { w: 1600 })}
                alt={b.image.alt}
                sizes="(min-width: 768px) 50vw, 100vw"
                wrapperClassName="aspect-[5/4] rounded-sm"
                direction={i % 2 === 1 ? "right" : "left"}
              />
            </div>
            <div className="md:col-span-5 md:col-start-auto">
              <ClipReveal direction="up" duration={0.8}>
                <p className="font-display text-display-sm text-moss-400">{b.index}</p>
                <p className="eyebrow mt-6">{b.eyebrow}</p>
              </ClipReveal>
              <LineReveal
                as="h3"
                lines={b.lines}
                className="mt-3 font-display text-display-md"
                delay={0.1}
              />
              <ClipReveal direction="up" delay={0.25} duration={0.8}>
                <p className="mt-6 text-[17px] leading-relaxed text-muted">{b.body}</p>
                <p className="mt-6 border-l-2 border-lotus pl-4 text-sm text-pond-ink">{b.fact}</p>
              </ClipReveal>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
