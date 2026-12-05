export const dynamic = "force-dynamic";

import Link from "next/link";
import { CatalogProvider } from "@/lib/providers/CatalogProvider";
import { RELATIONSHIPS } from "@/lib/intake";
import { HeroArt } from "@/components/HeroArt";
import { SiteHeader } from "@/components/ui";
import { primaryButton } from "@/components/styles";
import { CATEGORY_EMOJI, CATEGORY_LABELS, CATEGORY_TINT, RELATIONSHIP_ICONS, RELATIONSHIP_LABELS } from "./find/labels";

const STEPS = [
  { icon: "📝", title: "Tell us about them", text: "Who they are, what they love, your budget and when you need it. Takes about 2 minutes." },
  { icon: "🔎", title: "We search real shops", text: "We look through real products from web shops and brand stores like Nike, LEGO and IKEA, and drop anything over budget." },
  { icon: "🎁", title: "Pick from your shortlist", text: "Get up to 10 ideas, each with a price, a shop link and why it fits this person." },
];

const FEATURED_CATEGORIES = [
  "coffee-tea", "kitchen", "sports-fitness", "tech-gadgets", "books", "games-puzzles",
  "wellness-selfcare", "garden-plants", "audio-music", "experiences", "outdoor-travel", "kids-toys",
];

export default function Home() {
  const products = new CatalogProvider().all();
  const stores = [...new Set(products.map((p) => p.store))];
  // One real product photo per category tile (the first product in it that has one).
  const categoryPhoto: Record<string, string | undefined> = Object.fromEntries(
    FEATURED_CATEGORIES.map((c) => [c, products.find((p) => p.category === c && p.imageUrl)?.imageUrl ?? undefined]),
  );

  return (
    <>
      <SiteHeader
        right={
          <Link href="/find" className="rounded-btn bg-brand px-4 py-2 text-sm font-semibold text-brand-ink hover:bg-brand-hover">
            Find a gift
          </Link>
        }
      />

      <main>
        {/* Hero: the one thing that matters most */}
        <section className="mx-auto grid max-w-5xl items-center gap-8 px-4 pb-10 pt-8 md:grid-cols-2 md:pt-16">
          <div className="flex flex-col gap-5">
            <span className="w-fit rounded-btn bg-accent-soft px-3 py-1 text-sm font-semibold text-accent-ink">
              Free · No sign-up · 2 minutes
            </span>
            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">
              Find a gift they&apos;ll <span className="text-brand underline decoration-accent decoration-4 underline-offset-8">actually love.</span>
            </h1>
            <p className="text-lg text-muted">
              Answer a few quick questions about the person. We pick real gifts you can buy today, within your budget, each
              with a reason why it fits them.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/find" className={`${primaryButton} px-8 py-4 text-lg`}>
                Find a gift now →
              </Link>
              <a href="#how" className="inline-flex items-center justify-center px-4 py-3 font-medium underline-offset-4 hover:underline">
                How it works
              </a>
            </div>
            <p className="text-sm text-muted">
              <strong className="text-ink">{products.length}+</strong> real products from {stores.slice(0, 4).join(", ")} and more
            </p>
          </div>
          <HeroArt products={products} />
        </section>

        {/* Who is it for */}
        <section className="border-y border-line bg-surface py-10">
          <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Who are you shopping for?</h2>
              <p className="text-muted">Tap one to start.</p>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {RELATIONSHIPS.map((r) => (
                <Link
                  key={r}
                  href={`/find?for=${r}`}
                  className="flex flex-col items-center gap-2 rounded-card border border-line bg-page px-1 py-4 text-center text-xs font-semibold transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md sm:text-sm"
                >
                  <span className="text-3xl sm:text-4xl" aria-hidden>{RELATIONSHIP_ICONS[r]}</span>
                  {RELATIONSHIP_LABELS[r]}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto flex max-w-5xl scroll-mt-16 flex-col gap-6 px-4 py-12">
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl">How it works</h2>
          <ol className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-4 rounded-card border border-line bg-surface p-5 md:flex-col">
                <span className="font-display flex h-14 w-14 shrink-0 items-center justify-center rounded-card bg-accent-soft text-3xl font-extrabold text-brand" aria-hidden>
                  {i + 1}
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="font-bold">{s.title}</h3>
                  <p className="text-sm text-muted">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Categories */}
        <section className="mx-auto flex max-w-5xl flex-col gap-6 px-4 pb-12">
          <div>
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Gifts for every kind of person</h2>
            <p className="text-muted">From coffee lovers to padel players. We match ideas across all of these.</p>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {FEATURED_CATEGORIES.map((c) => (
              <div key={c} className="flex flex-col overflow-hidden rounded-card border border-line bg-surface">
                {categoryPhoto[c] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={categoryPhoto[c]} alt="" referrerPolicy="no-referrer" className="aspect-[4/3] w-full bg-white object-contain p-2" />
                ) : (
                  <div className={`flex aspect-[4/3] items-center justify-center bg-gradient-to-br text-4xl ${CATEGORY_TINT[c]}`} aria-hidden>
                    {CATEGORY_EMOJI[c]}
                  </div>
                )}
                <span className="px-2 py-2 text-center text-xs font-semibold sm:text-sm">{CATEGORY_LABELS[c]}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Why */}
        <section className="border-y border-line bg-surface py-12">
          <div className="mx-auto grid max-w-5xl gap-6 px-4 md:grid-cols-3">
            {[
              { icon: "🏷️", title: "Real products, real prices", text: `Only items from real shops like ${stores.slice(0, 3).join(", ")}. Nothing made up.` },
              { icon: "💬", title: "Picked for this person", text: "Every idea comes with a short reason based on what you told us." },
              { icon: "🏬", title: "Online or in a shop", text: "See what you can order in time, and what you can pick up in a shop near you." },
            ].map((f) => (
              <div key={f.title} className="flex gap-3">
                <span className="text-3xl" aria-hidden>{f.icon}</span>
                <div>
                  <h3 className="font-bold">{f.title}</h3>
                  <p className="text-sm text-muted">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Final call to action */}
        <section className="mx-auto max-w-5xl px-4 py-12">
          <div className="flex flex-col items-center gap-4 rounded-card bg-brand px-6 py-10 text-center text-brand-ink">
            <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">Ready to find the perfect gift?</h2>
            <p className="max-w-md opacity-90">It&apos;s free and takes about two minutes. No account needed.</p>
            <Link href="/find" className="rounded-btn bg-surface px-8 py-4 text-lg font-bold text-ink shadow-md hover:opacity-90">
              Start now →
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-6 text-center text-sm text-muted">
        GiftMatch · Prices and stock can change, always check the shop.
      </footer>
    </>
  );
}
