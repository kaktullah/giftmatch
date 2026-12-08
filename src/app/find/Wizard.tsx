"use client";

import { useState } from "react";
import {
  AGE_RANGES,
  COUNTRIES,
  GENDERS,
  GENERIC_GIFTS,
  INTEREST_TAGS,
  IntakeSchema,
  OCCASIONS,
  RELATIONSHIPS,
  type Intake,
} from "@/lib/intake";
import type { RecommendResult } from "@/lib/demoRecommend";
import { Chip, Field, OptionCard, SiteHeader, StyleSlider, inputClass, primaryButton, secondaryButton } from "@/components/ui";
import {
  COUNTRY_LABELS,
  GENDER_LABELS,
  INTEREST_ICONS,
  OCCASION_ICONS,
  OCCASION_LABELS,
  RELATIONSHIP_ICONS,
  RELATIONSHIP_LABELS,
} from "./labels";
import { Results } from "./Results";
import { useTurnstile } from "./useTurnstile";

type Draft = Omit<Intake, "relationship" | "ageRange" | "occasion"> & {
  relationship?: Intake["relationship"];
  ageRange?: Intake["ageRange"];
  occasion?: Intake["occasion"];
};

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

const today = new Date();
const initialDraft: Draft = {
  country: "NL",
  neededBy: isoDate(new Date(today.getTime() + 7 * 86400000)),
  budgetMinEur: 0,
  budgetMaxEur: 50,
  interestTags: [],
  interestText: "",
  style: { practicalSentimental: 50, experienceObject: 50, classicTrendy: 50 },
  avoid: [],
  allowClothing: false,
};

const BUDGET_PRESETS = [20, 50, 100, 250, 500, 1000];

const STEPS = ["Who", "When", "Budget", "Interests", "Style", "Avoid"] as const;

/** Title and one helpful line per step, so each screen has one clear question. */
const STEP_COPY: Record<(typeof STEPS)[number], { title: string; sub: string }> = {
  Who: { title: "Who is the gift for?", sub: "No names needed. Just the basics." },
  When: { title: "What's the occasion?", sub: "We only show gifts that arrive in time." },
  Budget: { title: "What's your budget?", sub: "We pick the best fit within your range, not the most expensive." },
  Interests: { title: "What are they into?", sub: "Tap everything that fits. Details help most." },
  Style: { title: "What kind of gift?", sub: "Drag the sliders. Leave them in the middle if you're not sure." },
  Avoid: { title: "Anything to avoid?", sub: "Skip things they already have or don't want." },
};

export type ApiResult = RecommendResult & { requestId: string | null; mode: string; limited?: boolean; captchaFailed?: boolean };

export function Wizard({ initialRelationship }: { initialRelationship?: Intake["relationship"] }) {
  // The human check lives outside the steps/results switch so it stays loaded
  // between searches. It is invisible unless Cloudflare asks for a tick.
  const { containerRef, getToken } = useTurnstile();
  return (
    <>
      <WizardSteps initialRelationship={initialRelationship} getToken={getToken} />
      <div ref={containerRef} className="fixed bottom-20 left-1/2 z-50 w-full max-w-xs -translate-x-1/2 empty:hidden" />
    </>
  );
}

function WizardSteps({
  initialRelationship,
  getToken,
}: {
  initialRelationship?: Intake["relationship"];
  getToken: () => Promise<string | null>;
}) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>({ ...initialDraft, relationship: initialRelationship });
  const [avoidInput, setAvoidInput] = useState("");
  /** Raw text of the budget box, so typing (or clearing) never jumps around. */
  const [budgetText, setBudgetText] = useState(String(initialDraft.budgetMaxEur));
  const [minBudgetText, setMinBudgetText] = useState("");
  const toggleAvoid = (item: string) =>
    set("avoid", draft.avoid.includes(item) ? draft.avoid.filter((a) => a !== item) : [...draft.avoid, item]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ApiResult | null>(null);
  const [intake, setIntake] = useState<Intake | null>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const toggleTag = (tag: string) =>
    set("interestTags", draft.interestTags.includes(tag) ? draft.interestTags.filter((t) => t !== tag) : [...draft.interestTags, tag]);
  const addAvoid = () => {
    const items = avoidInput.split(",").map((s) => s.trim()).filter(Boolean);
    if (items.length) set("avoid", [...new Set([...draft.avoid, ...items])]);
    setAvoidInput("");
  };

  /** Checks only what the current step asks for. */
  function stepError(): string | null {
    switch (STEPS[step]) {
      case "Who":
        if (!draft.relationship) return "Who is the gift for?";
        if (!draft.ageRange) return "Pick an age range.";
        return null;
      case "When":
        if (!draft.occasion) return "Pick an occasion.";
        if (!draft.neededBy || draft.neededBy < isoDate(new Date())) return "Pick a date from today onwards.";
        return null;
      case "Budget":
        if (!Number.isFinite(draft.budgetMaxEur) || draft.budgetMaxEur < 1) return "Enter a budget of at least €1.";
        if (draft.budgetMaxEur > 100000) return "That's a very big budget. Please enter €100,000 or less.";
        if (draft.budgetMinEur > draft.budgetMaxEur) return "The minimum can't be higher than the maximum.";
        return null;
      case "Interests":
        if (draft.interestTags.length === 0 && !draft.interestText.trim()) return "Pick at least one interest or describe them.";
        return null;
      default:
        return null;
    }
  }

  async function fetchResults(input: Intake, feedback = { liked: [] as string[], disliked: [] as string[] }) {
    setLoading(true);
    setError(null);
    try {
      const captchaToken = (await getToken()) ?? undefined;
      const res = await fetch("/api/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intake: input, feedback, captchaToken }),
      });
      if (res.status === 429) {
        const { retryAfterSec } = (await res.json().catch(() => ({}))) as { retryAfterSec?: number };
        const minutes = Math.max(1, Math.ceil((retryAfterSec ?? 600) / 60));
        setError(`You've searched a lot in a short time. Please wait about ${minutes} minute${minutes === 1 ? "" : "s"} and try again.`);
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setResult((await res.json()) as ApiResult);
    } catch {
      setError("Something went wrong while finding gifts. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function next() {
    const err = stepError();
    if (err) return setError(err);
    setError(null);
    if (step < STEPS.length - 1) return setStep(step + 1);

    const pendingAvoid = avoidInput.split(",").map((s) => s.trim()).filter(Boolean);
    const parsed = IntakeSchema.safeParse({ ...draft, avoid: [...new Set([...draft.avoid, ...pendingAvoid])] });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Please check your answers.");
    setIntake(parsed.data);
    await fetchResults(parsed.data);
  }

  if (result && intake) {
    return (
      <Results
        result={result}
        intake={intake}
        loading={loading}
        error={error}
        onFeedback={(feedback) => fetchResults(intake, feedback)}
        onRestart={() => {
          setResult(null);
          setStep(0);
        }}
      />
    );
  }

  const copy = STEP_COPY[STEPS[step]];

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader right={<span className="text-sm font-medium text-muted">Step {step + 1} of {STEPS.length}</span>} />
      <div className="h-1.5 w-full bg-line" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1}>
        <div className="h-full rounded-r-full bg-brand transition-all duration-300" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </div>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold tracking-tight">{copy.title}</h1>
          <p className="text-muted">{copy.sub}</p>
        </div>

        <section className="flex flex-1 flex-col gap-7">
          {STEPS[step] === "Who" && (
            <>
              <div className="grid grid-cols-4 gap-2">
                {RELATIONSHIPS.map((r) => (
                  <OptionCard key={r} selected={draft.relationship === r} onClick={() => set("relationship", r)} icon={RELATIONSHIP_ICONS[r]} label={RELATIONSHIP_LABELS[r]} />
                ))}
              </div>
              <Field label="How old are they?">
                <div className="flex flex-wrap gap-2">
                  {AGE_RANGES.map((a) => (
                    <Chip key={a} selected={draft.ageRange === a} onClick={() => set("ageRange", a)}>{a}</Chip>
                  ))}
                </div>
              </Field>
              <Field label="Gender" hint="Optional">
                <div className="flex flex-wrap gap-2">
                  {GENDERS.map((g) => (
                    <Chip key={g} selected={draft.gender === g} onClick={() => set("gender", draft.gender === g ? undefined : g)}>{GENDER_LABELS[g]}</Chip>
                  ))}
                </div>
              </Field>
              <Field label="Where do they live?" hint="For shipping">
                <div className="flex flex-wrap gap-2">
                  {COUNTRIES.map((c) => (
                    <Chip key={c} selected={draft.country === c} onClick={() => set("country", c)}>{COUNTRY_LABELS[c]}</Chip>
                  ))}
                </div>
              </Field>
            </>
          )}

          {STEPS[step] === "When" && (
            <>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {OCCASIONS.map((o) => (
                  <OptionCard key={o} selected={draft.occasion === o} onClick={() => set("occasion", o)} icon={OCCASION_ICONS[o]} label={OCCASION_LABELS[o]} />
                ))}
              </div>
              <Field label="When do you need it?">
                <input type="date" className={inputClass} min={isoDate(new Date())} value={draft.neededBy} onChange={(e) => set("neededBy", e.target.value)} />
              </Field>
            </>
          )}

          {STEPS[step] === "Budget" && (
            <>
              <div className="grid grid-cols-3 gap-2">
                {BUDGET_PRESETS.map((max) => (
                  <button
                    key={max}
                    type="button"
                    aria-pressed={draft.budgetMaxEur === max}
                    onClick={() => {
                      set("budgetMaxEur", max);
                      setBudgetText(String(max));
                    }}
                    className={`flex flex-col items-center rounded-card border-2 px-2 py-3 transition ${
                      draft.budgetMaxEur === max ? "border-brand bg-brand-soft text-brand" : "border-line bg-surface hover:border-muted"
                    }`}
                  >
                    <span className="text-xs font-medium opacity-80">up to</span>
                    <span className="text-xl font-extrabold">€{max.toLocaleString("en")}</span>
                  </button>
                ))}
              </div>
              <Field label="Or type your own range">
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1 text-sm text-muted">
                    From (€), optional
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="0"
                      className={inputClass}
                      value={minBudgetText}
                      onChange={(e) => {
                        const text = e.target.value.replace(/[^0-9]/g, "").slice(0, 6);
                        setMinBudgetText(text);
                        set("budgetMinEur", text === "" ? 0 : Number(text));
                      }}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-sm text-muted">
                    Up to (€)
                    <input
                      type="text"
                      inputMode="numeric"
                      className={inputClass}
                      value={budgetText}
                      onChange={(e) => {
                        const text = e.target.value.replace(/[^0-9]/g, "").slice(0, 6);
                        setBudgetText(text);
                        set("budgetMaxEur", text === "" ? 0 : Number(text));
                      }}
                    />
                  </label>
                </div>
              </Field>
            </>
          )}

          {STEPS[step] === "Interests" && (
            <>
              <Field label="Tell us in your own words" hint="This helps the most. No names needed.">
                <textarea
                  rows={3}
                  maxLength={500}
                  className={inputClass}
                  placeholder="e.g. into padel lately, drinks black coffee, hates clutter"
                  value={draft.interestText}
                  onChange={(e) => set("interestText", e.target.value)}
                />
              </Field>
              <Field label="Or tap their interests">
                <div className="flex flex-wrap gap-2">
                  {INTEREST_TAGS.map((t) => (
                    <Chip key={t} selected={draft.interestTags.includes(t)} onClick={() => toggleTag(t)}>
                      <span aria-hidden>{INTEREST_ICONS[t]}</span> {t}
                    </Chip>
                  ))}
                </div>
              </Field>
            </>
          )}

          {STEPS[step] === "Style" && (
            <>
              <StyleSlider left="🛠️ Practical" right="Sentimental 💌" value={draft.style.practicalSentimental} onChange={(v) => set("style", { ...draft.style, practicalSentimental: v })} />
              <StyleSlider left="🎟️ Experience" right="Something to keep 📦" value={draft.style.experienceObject} onChange={(v) => set("style", { ...draft.style, experienceObject: v })} />
              <StyleSlider left="🏛️ Classic" right="Trendy ✨" value={draft.style.classicTrendy} onChange={(v) => set("style", { ...draft.style, classicTrendy: v })} />
            </>
          )}

          {STEPS[step] === "Avoid" && (
            <>
              <Field label="Skip the usual suspects?" hint="Tap the common gifts they probably already have.">
                <div className="flex flex-wrap gap-2">
                  {GENERIC_GIFTS.map((g) => (
                    <Chip key={g} selected={draft.avoid.includes(g)} onClick={() => toggleAvoid(g)}>{g}</Chip>
                  ))}
                </div>
              </Field>
              <Field label="Anything else they own or don't want" hint="Separate with commas, e.g. AeroPress, alcohol">
                <div className="flex gap-2">
                  <input
                    className={inputClass}
                    value={avoidInput}
                    onChange={(e) => setAvoidInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addAvoid();
                      }
                    }}
                  />
                  <button type="button" onClick={addAvoid} className={`${secondaryButton} px-4`}>Add</button>
                </div>
                {draft.avoid.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {draft.avoid.filter((a) => !(GENERIC_GIFTS as readonly string[]).includes(a)).map((a) => (
                      <Chip key={a} selected onClick={() => set("avoid", draft.avoid.filter((x) => x !== a))}>{a} ✕</Chip>
                    ))}
                  </div>
                )}
              </Field>
              <label className="flex items-center gap-3 rounded-card border border-line bg-surface p-4">
                <input type="checkbox" className="h-5 w-5 accent-brand" checked={draft.allowClothing} onChange={(e) => set("allowClothing", e.target.checked)} />
                <span className="font-medium">👕 Clothing is OK</span>
              </label>
              {draft.allowClothing && (
                <div className="grid grid-cols-3 gap-3">
                  {(["top", "bottom", "shoe"] as const).map((k) => (
                    <Field key={k} label={k === "top" ? "Top" : k === "bottom" ? "Trousers" : "Shoe"} hint="Optional">
                      <input
                        className={inputClass}
                        maxLength={10}
                        value={draft.sizes?.[k] ?? ""}
                        onChange={(e) => set("sizes", { ...draft.sizes, [k]: e.target.value || undefined })}
                      />
                    </Field>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        {error && <p role="alert" className="rounded-btn bg-red-50 p-3 text-sm font-medium text-red-700">{error}</p>}
      </main>

      <footer className="sticky bottom-0 border-t border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl gap-3 px-4 py-3">
          {step > 0 && (
            <button type="button" onClick={() => { setError(null); setStep(step - 1); }} className={secondaryButton}>
              Back
            </button>
          )}
          <button type="button" onClick={next} disabled={loading} className={`${primaryButton} flex-1`}>
            {loading ? "Finding gifts…" : step === STEPS.length - 1 ? "Show my gift ideas 🎁" : "Next →"}
          </button>
        </div>
      </footer>
    </div>
  );
}
