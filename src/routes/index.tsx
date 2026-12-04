import type { ReactNode } from "react";
import { createFileRoute, createLink, Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "@phosphor-icons/react";
import { OrreryHero } from "../components/orrery-hero";
import { ExpandingArrowButton } from "../components/motion/expanding-arrow-button";
import { ButtonLink } from "../components/motion/button/base";
import { HeroConversation } from "../components/chart/hero-conversation";
import {
  ClosingBand,
  HeroBanner,
  mediaPanelClassName,
  PageStatement,
  SectionHeading,
  SiteFooter,
  SiteFrame,
  SiteHeader,
} from "../components/site-frame";

export const Route = createFileRoute("/")({
  component: LandingPage,
  head: () => ({
    meta: [
      { title: "Ascendant - Free Horoscope Calculator" },
      {
        name: "description",
        content:
          "Understand your horoscope with a free Vedic horoscope calculator. Enter your birth date, time, and place to see your ascendant, moon sign, and dashas.",
      },
      {
        property: "og:title",
        content: "Ascendant - Free Horoscope Calculator",
      },
      {
        property: "og:description",
        content:
          "Understand your horoscope with a free Vedic horoscope calculator. Enter your birth date, time, and place to see your ascendant, moon sign, and dashas.",
      },
    ],
  }),
});

/** Router-aware versions: client navigation, preloading and typed routes. */
const ArrowLink = createLink(ExpandingArrowButton);
const BaseLink = createLink(ButtonLink);

const FEATURES = [
  {
    title: "Rashi and Varga charts",
    description:
      "Your main birth chart, plus fifteen divisional charts from Hora to Shashtiamsa, Navamsha included.",
  },
  {
    title: "Krishnamurthi Paddhati",
    description: "Star lords, sub lords, and the houses each planet signifies.",
  },
  {
    title: "Dashas",
    description:
      "Vimshottari, Chara, and Sthira timelines, with the period you are in now.",
  },
  {
    title: "Jaimini and Sarvashtakavarga",
    description: "Karakas, Arudha Pada, and a score for every sign.",
  },
] as const;

const DOCS_PAGES = [
  {
    title: "Quickstart",
    description: "Calculate your first chart and the dasha running today",
    page: "quickstart",
  },
  {
    title: "Guides",
    description: "Settings, divisional charts, dashas, transits, errors, and more",
    page: "guides/settings",
  },
  {
    title: "Skills and plugins",
    description: "Analyse saved charts from OpenCode, Claude Code, Codex, and more",
    page: "skills",
  },
  {
    title: "API reference",
    description: "Effect services for charts, dashas, and transits",
    page: "api-reference/chart",
  },
] as const;

const rowClassName =
  "grid gap-x-8 gap-y-1.5 py-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-baseline sm:py-7";
const rowTitleClassName = "text-foreground text-lg font-medium sm:text-xl";
const rowTextClassName =
  "text-muted-foreground text-base leading-relaxed text-pretty";

/**
 * A band with its heading in a narrow left column and its content in a wide
 * right one; they stack below the large breakpoint.
 */
function SplitSection({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="reveal section-rule grid gap-x-12 gap-y-10 py-16 sm:py-24 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <SectionHeading title={title} subtitle={subtitle} />
      </div>
      <div className="lg:col-span-8">{children}</div>
    </section>
  );
}

function LandingPage() {
  return (
    <main className="bg-background text-foreground flex min-h-screen flex-col antialiased">
      <div aria-hidden="true" className="paper-grain" />

      <SiteFrame className="flex-none">
        <SiteHeader />
        <PageStatement>
          Unlike the broad and vague magazine horoscopes that only use your{" "}
          <span className="italic">sun sign</span>, we use a complete picture
          of the sky when and where you were born to generate your full
          horoscope.
        </PageStatement>
      </SiteFrame>

      <HeroBanner
        label="Ascendant horoscope calculator"
        title="Understand your horoscope."
        lead="Enter a birth date, time, and place. It is free, with nothing to install."
      >
        <ArrowLink to="/chart" className="w-full sm:w-auto">Create horoscope</ArrowLink>
        <BaseLink to="/docs/$" params={{ _splat: "" }} variant="secondary" size="lg" className="w-full sm:w-auto">
          Read the docs
        </BaseLink>
      </HeroBanner>

      <SiteFrame>
        <section className="grid items-center gap-x-12 gap-y-12 py-16 sm:py-24 lg:grid-cols-2">
          <div className={mediaPanelClassName}>
            <OrreryHero />
          </div>
          <div className="reveal">
            <SectionHeading
              title="What you get"
              subtitle="The charts, timelines, and scores astrologers read, calculated from your birth date, time, and place."
            />
            <ul className="divide-border border-border mt-8 divide-y border-t">
              {FEATURES.map((feature) => (
                <li key={feature.title} className="py-5">
                  <h3 className={rowTitleClassName}>{feature.title}</h3>
                  <p className={`mt-1.5 ${rowTextClassName}`}>{feature.description}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="reveal bg-card mb-16 grid items-center gap-10 rounded-[1.75rem] px-6 py-12 sm:mb-24 sm:px-12 sm:py-16 lg:grid-cols-2 lg:gap-12">
          <div className="flex flex-col items-start">
            <h2 className="text-foreground font-serif text-3xl leading-tight tracking-tight text-balance sm:text-4xl lg:text-5xl">
              Ask an assistant about your chart
            </h2>
            <p className="text-muted-foreground mt-4 max-w-lg text-base leading-relaxed text-pretty sm:text-lg">
              Send your horoscope to ChatGPT, Claude, or Gemini, or install
              the skill.
            </p>
            <BaseLink
              to="/docs/$"
              params={{ _splat: "skills" }}
              size="lg"
              className="mt-8 w-full sm:w-auto"
            >
              Get the skill
            </BaseLink>
          </div>
          <div className="flex justify-center">
            <HeroConversation />
          </div>
        </section>

        <SplitSection
          title="For developers"
          subtitle="Ascendant is also an open-source, Effect-first TypeScript library for sidereal astrology."
        >
          <ul className="divide-border -my-6 divide-y sm:-my-7">
            {DOCS_PAGES.map((doc) => (
              <li key={doc.page}>
                <Link
                  to="/docs/$"
                  params={{ _splat: doc.page }}
                  className={`group relative pe-10 ${rowClassName}`}
                >
                  <h3 className={rowTitleClassName}>{doc.title}</h3>
                  <p className={rowTextClassName}>{doc.description}</p>
                  <ArrowRightIcon
                    aria-hidden="true"
                    className="text-muted-foreground group-hover:text-foreground absolute end-0 top-1/2 size-5 -translate-y-1/2 transition-[translate,color] duration-(--duration-fast) ease-(--ease-out) motion-safe:group-hover:translate-x-1 motion-safe:group-focus-visible:translate-x-1"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </SplitSection>

        <ClosingBand
          title="Create your horoscope today"
          description="Enter a birth date, time, and place. It is free, with nothing to install."
        >
          <ArrowLink to="/chart" className="w-full sm:w-auto">
            Create horoscope
          </ArrowLink>
        </ClosingBand>

        <SiteFooter />
      </SiteFrame>
    </main>
  );
}
