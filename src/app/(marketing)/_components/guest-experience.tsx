import { Check } from "lucide-react";
import Image from "next/image";
import { invitationEvents } from "../_data/wedding-preview";

const highlights = [
  "Personalized invitation links",
  "Separate RSVPs for every ceremony",
  "Private wedding photo galleries",
  "QR codes for guest photo uploads",
];

export function GuestExperience() {
  return (
    <section className="border-t border-line py-16 lg:py-28">
      <div className="page-width grid items-center gap-8 lg:grid-cols-12 lg:gap-6">
        <div className="space-y-5 lg:col-span-5 lg:space-y-6">
          <h2 className="section-heading text-forest lg:text-[clamp(2.625rem,4.2vw,3.25rem)]">
            Thoughtful for you.
            <br />
            <em>Effortless for your guests.</em>
          </h2>
          <p className="section-copy max-w-lg text-pretty">
            Share personalized invitations, collect attendance confirmations and bring wedding
            memories together through a simple mobile experience.
          </p>
          <ul className="space-y-3">
            {highlights.map((item) => (
              <li key={item} className="flex items-center gap-2">
                <Check
                  aria-hidden
                  className="size-5 shrink-0 rounded-full bg-sage p-1 text-forest"
                  strokeWidth={2.5}
                />
                {item}
              </li>
            ))}
          </ul>
          <p className="text-sm font-semibold text-forest">
            No app download. No guest account required.
          </p>
        </div>
        <div className="flex flex-col items-center justify-center gap-6 text-sm sm:flex-row lg:col-span-7 lg:gap-4 xl:gap-6">
          <article className="w-full max-w-sm space-y-4 rounded-3xl border border-line bg-white p-4 text-center shadow-phone sm:max-w-[290px]">
            <p className="flex items-center justify-between text-xs font-semibold tracking-widest text-muted uppercase">
              Sample invitation
              <span className="size-2 rounded-full bg-champagne" />
            </p>
            <div className="relative h-48 sm:h-44">
              <Image
                fill
                src="/images/marketing/couple.jpg"
                alt="Aarav and Meera’s wedding portrait"
                className="rounded-2xl object-cover"
                sizes="(min-width: 640px) 260px, 90vw"
              />
            </div>
            <div>
              <h3 className="mb-1 font-display text-4xl text-forest">Aarav &amp; Meera</h3>
              <p className="leading-relaxed text-muted">
                15 February 2027
                <br />
                Udaipur, Rajasthan
              </p>
            </div>
            <p className="rounded-xl border border-line bg-ivory p-3">
              You’re invited to join us for {invitationEvents.map((e) => e.name).join(" and ")}.
            </p>
            <p className="rounded-xl bg-forest py-3 font-medium text-ivory">
              {invitationEvents.map((event) => event.day).join(" & ")} February 2027
            </p>
          </article>
          <article className="w-full max-w-sm space-y-4 rounded-3xl border border-line bg-white p-4 shadow-phone sm:mt-10 sm:max-w-[290px]">
            <div>
              <p className="text-xs font-semibold tracking-widest text-forest uppercase">
                Sample RSVP
              </p>
              <h3 className="mt-1 text-lg font-semibold">Will you be joining us?</h3>
            </div>
            {invitationEvents.map((event) => (
              <div
                key={event.name}
                className="space-y-3 rounded-2xl border border-line bg-ivory p-3"
              >
                <div className="flex flex-wrap justify-between gap-1 text-muted">
                  <span className="font-semibold text-forest">{event.name}</span>
                  {event.day} February 2027
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-center text-xs font-semibold">
                  <span className="grid place-items-center rounded-md bg-sage px-1 py-2 text-forest">
                    Attending
                  </span>
                  <span
                    aria-hidden
                    className="rounded-md border border-line bg-white px-1 py-2 text-muted"
                  >
                    Unable to attend
                  </span>
                </div>
                <p className="flex justify-between text-muted">
                  Number of attendees <span className="font-semibold text-forest">2</span>
                </p>
              </div>
            ))}
            <p className="flex items-center justify-center gap-2 rounded-xl bg-forest py-3 font-medium text-ivory">
              <Check size={16} aria-hidden />
              Response saved
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
