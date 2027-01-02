import { BrandLogo } from "@/components/brand-logo";
import { PreviewNotice } from "./preview-notice";

function FooterNotice({ action }: { action: "Contact" | "Privacy Policy" | "Terms of Service" }) {
  return (
    <PreviewNotice action={action}>
      <button type="button" className="py-2 text-left hover:underline">
        {action}
      </button>
    </PreviewNotice>
  );
}

export function MarketingFooter() {
  return (
    <footer className="bg-emerald-deep py-12 text-sm text-ivory/85 lg:py-14">
      <div className="page-width">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
          <div className="col-span-full lg:col-span-3">
            <a href="#top" className="inline-flex text-ivory">
              <BrandLogo />
            </a>
            <p className="mt-2">Wedding planning, beautifully organized.</p>
          </div>
          <nav aria-label="Product" className="flex flex-col items-start">
            <h2 className="mb-2 text-xs font-semibold tracking-widest text-ivory uppercase">
              Product
            </h2>
            <a className="py-2 hover:underline" href="#features">
              Features
            </a>
            <a className="py-2 hover:underline" href="#how-it-works">
              How It Works
            </a>
          </nav>
          <nav aria-label="Support" className="flex flex-col items-start">
            <h2 className="mb-2 text-xs font-semibold tracking-widest text-ivory uppercase">
              Support
            </h2>
            <a className="py-2 hover:underline" href="#faq">
              FAQ
            </a>
            <FooterNotice action="Contact" />
          </nav>
          <nav aria-label="Legal" className="flex flex-col items-start">
            <h2 className="mb-2 text-xs font-semibold tracking-widest text-ivory uppercase">
              Legal
            </h2>
            <FooterNotice action="Privacy Policy" />
            <FooterNotice action="Terms of Service" />
          </nav>
        </div>
        <p className="mt-8 border-t border-ivory/15 pt-6">
          © {new Date().getFullYear()} Make My Marriage. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
