import type { Metadata } from "next";
import { ArrowDownRight, ArrowRight } from "lucide-react";
import { Button, buttonStyles } from "@/components/ui/button";
import { DashboardPreview } from "./_components/dashboard-preview";
import { Faq } from "./_components/faq";
import { Features } from "./_components/features";
import { GuestExperience } from "./_components/guest-experience";
import { MarketingFooter } from "./_components/marketing-footer";
import { Navigation } from "./_components/navigation";
import { PreviewNotice } from "./_components/preview-notice";

export const metadata: Metadata = {
  title: "Make My Marriage — Wedding Planning for Indian Couples",
  description:
    "Preview a shared wedding planner for Indian couples and families. Organize ceremonies, track RSVPs for each event and coordinate expenses together.",
};

const steps = [
  [
    "Create your wedding",
    "Add your wedding details, dates and ceremonies to create your personal workspace.",
  ],
  [
    "Bring everyone together",
    "Invite your partner and family, organize your guest list and assign responsibilities.",
  ],
  [
    "Enjoy the journey",
    "Track RSVPs, manage preparations and stay informed as your wedding approaches.",
  ],
];

function PlanWedding({ inverse = false }: { inverse?: boolean }) {
  return (
    <PreviewNotice action="Plan My Wedding">
      <Button variant={inverse ? "inverse" : "primary"}>
        Plan My Wedding{" "}
        <ArrowRight
          size={16}
          className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
          aria-hidden
        />
      </Button>
    </PreviewNotice>
  );
}

function Hero() {
  return (
    <section className="overflow-clip pt-10 pb-16 md:pt-16 lg:pb-28">
      <div className="page-width">
        <div className="mx-auto flex max-w-[780px] flex-col items-center gap-4 text-center text-forest md:gap-6">
          <p className="text-xs font-semibold tracking-[0.1em] uppercase">
            Wedding planning for Indian couples
          </p>
          <h1 className="font-display text-[clamp(2.5rem,11.3vw,5.25rem)] leading-[1.09] tracking-[-0.012em] md:leading-[1.048] md:tracking-[-0.018em]">
            Make room for the
            <br />
            <em>moments that matter.</em>
          </h1>
          <p className="section-copy max-w-[640px] text-pretty">
            Plan your ceremonies, manage guests, track expenses and bring your families together.
            Everything you need to organize your wedding, in one shared space.
          </p>
          <div className="flex w-full flex-col justify-center gap-2 pt-1 sm:flex-row sm:gap-4">
            <PlanWedding />
            <a className={buttonStyles("outline")} href="#how-it-works">
              See How It Works <ArrowDownRight size={16} aria-hidden />
            </a>
          </div>
        </div>
        <DashboardPreview />
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how-it-works" className="border-t border-line bg-sage py-16 lg:py-28">
      <div className="page-width">
        <h2 className="section-heading max-w-[600px] text-forest">
          A simpler way to plan your wedding.
        </h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3 lg:mt-14">
          {steps.map(([title, copy], index) => (
            <li key={title} className="space-y-3 text-forest lg:space-y-4">
              <div aria-hidden className="section-heading flex items-center gap-4 text-forest/80">
                0{index + 1}
                <span className="h-px flex-1 bg-forest/20" />
              </div>
              <h3 className="text-[22px] font-semibold tracking-tight lg:text-2xl">{title}</h3>
              <p className="leading-relaxed text-pretty text-ink/75">{copy}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <div id="top">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-white focus:p-3"
      >
        Skip to content
      </a>
      <Navigation />
      <main id="main">
        <Hero />
        <Features />
        <HowItWorks />
        <GuestExperience />
        <Faq />
        <section className="bg-forest py-16 text-ivory lg:py-28">
          <div className="page-width flex flex-col gap-6 text-center sm:items-center">
            <h2 className="section-heading">
              Your wedding deserves
              <br />
              <em>your full attention.</em>
            </h2>
            <p className="max-w-[560px] leading-relaxed text-pretty text-ivory/85 lg:text-lg">
              Let Make My Marriage help you organize the details, so you can enjoy every moment.
            </p>
            <PlanWedding inverse />
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
