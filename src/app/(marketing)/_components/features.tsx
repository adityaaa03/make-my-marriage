import Image from "next/image";
import type { ReactNode } from "react";
import { ceremonies, expenses, photos, rsvp } from "../_data/wedding-preview";

function Feature({
  title,
  description,
  className,
  children,
}: {
  title: string;
  description: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <article
      className={`flex flex-col justify-between gap-5 rounded-3xl border border-line p-5 motion-safe:transition-transform motion-safe:duration-300 motion-safe:hover:-translate-y-0.5 sm:p-6 xl:gap-6 xl:p-8 ${className}`}
    >
      <div>
        <h3 className="text-[22px] font-semibold tracking-tight text-forest sm:text-2xl">
          {title}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-muted lg:text-base">{description}</p>
      </div>
      <div className="rounded-2xl border border-line bg-white p-4 text-[13px] tabular-nums sm:text-sm xl:p-5">
        {children}
      </div>
    </article>
  );
}

const guests = [
  ["RS", "Rajesh Sharma", "Haldi · Sangeet · Wedding", "Attending"],
  ["NG", "Neha Gupta", "Mehndi · Wedding", "Pending"],
  ["AV", "Amit Verma", "Sangeet · Wedding · Reception", "Attending"],
] as const;

const tasks = [
  ["Finalize catering menu", "Meera’s parents", "SK"],
  ["Confirm wedding photographer", "Aarav", "A"],
  ["Review guest arrangements", "Rohan (brother)", "RK"],
] as const;

const vendors = [
  ["Studio Kora", "Photographer · Udaipur", "Booked"],
  ["Saffron & Sage", "Caterer · 450 guests", "Booked"],
  ["Ambara Decor", "Decorator · Mandap & Sangeet", "Shortlisted"],
] as const;

function Status({ children }: { children: string }) {
  const waiting = children === "Pending" || children === "Shortlisted";
  return (
    <span
      className={`ml-auto rounded-full px-2 py-1 text-xs font-medium ${waiting ? "bg-champagne/15 text-ochre" : "bg-sage text-forest"}`}
    >
      {children}
    </span>
  );
}

export function Features() {
  return (
    <section id="features" className="border-t border-line bg-white py-16 lg:py-28">
      <div className="page-width">
        <h2 className="section-heading text-forest">Everything in its place.</h2>
        <p className="section-copy mt-4 max-w-[640px] text-pretty">
          From the first guest list to the final celebration, keep every detail of your wedding
          organized.
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:mt-14 lg:grid-cols-12 lg:gap-6">
          <Feature
            title="Guests & RSVPs"
            description="Know who’s coming to every ceremony."
            className="bg-ivory lg:col-span-7"
          >
            <div className="flex flex-wrap justify-between gap-1 text-xs text-muted sm:text-sm">
              <span>
                {rsvp.ceremony.name} · {rsvp.invited} parties
              </span>
              <span className="font-semibold text-forest">{rsvp.percent}% attending</span>
            </div>
            <div className="my-4 h-2 overflow-hidden rounded-full bg-sage">
              <div style={{ width: `${rsvp.percent}%` }} className="h-full bg-forest" />
            </div>
            <ul className="space-y-3">
              {guests.map(([initials, name, events, status]) => (
                <li key={name} className="flex items-center gap-2">
                  <span className="hidden size-8 shrink-0 place-items-center rounded-full bg-ivory text-xs text-forest lg:grid">
                    {initials}
                  </span>
                  <div className="font-medium">
                    {name}
                    <span className="hidden text-xs font-normal text-muted lg:block">{events}</span>
                  </div>
                  <Status>{status}</Status>
                </li>
              ))}
            </ul>
          </Feature>
          <Feature
            title="Wedding Events"
            description="Plan every ceremony, your way."
            className="bg-sage lg:col-span-5"
          >
            <ul className="divide-y divide-line">
              {ceremonies.slice(0, 4).map(({ name, day, venue, time }) => (
                <li key={name} className="flex items-center gap-2 py-2 first:pt-0 last:pb-0">
                  <span className="hidden size-2 rounded-full bg-champagne lg:block" />
                  <div className="font-medium">
                    {name}
                    <span className="text-xs font-normal text-muted lg:block">
                      <span className="lg:hidden"> · </span>
                      {venue}
                      <span className="hidden lg:inline"> · {time}</span>
                    </span>
                  </div>
                  <span className="ml-auto shrink-0 text-muted">{day} Feb</span>
                </li>
              ))}
            </ul>
          </Feature>
          <Feature
            title="Expense Tracking"
            description="Keep wedding spending clear and organized."
            className="bg-ivory lg:col-span-5 lg:bg-white"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-muted">
              Total recorded{" "}
              <span className="text-xl font-semibold text-forest lg:text-2xl">
                {expenses.total}
              </span>
            </div>
            <div className="my-5 h-2.5 overflow-hidden rounded-full bg-champagne">
              <div className="h-full w-[53%] bg-forest" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {Object.entries({
                "Bride’s family": expenses.bride,
                "Groom’s family": expenses.groom,
              }).map(([family, amount]) => (
                <div key={family} className="text-xs text-muted sm:text-sm">
                  {family}
                  <span className="mt-1 block text-sm font-semibold text-ink sm:text-base">
                    {amount}
                  </span>
                </div>
              ))}
            </div>
          </Feature>
          <Feature
            title="Family Collaboration"
            description="Share responsibilities with the people you trust."
            className="bg-white lg:col-span-7 lg:bg-ivory"
          >
            <ul className="divide-y divide-line">
              {tasks.map(([task, owner, initials]) => (
                <li key={task} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="hidden size-4 rounded border border-forest/40 lg:block" />
                  {task}
                  <span className="ml-auto hidden text-muted lg:inline">{owner}</span>
                  <span className="ml-auto grid size-7 shrink-0 place-items-center rounded-full bg-sage text-xs font-semibold text-forest lg:ml-0">
                    {initials}
                  </span>
                </li>
              ))}
            </ul>
          </Feature>
          <Feature
            title="Vendor Management"
            description="Keep every vendor and important detail within reach."
            className="bg-sage lg:col-span-6"
          >
            <ul className="divide-y divide-line">
              {vendors.map(([vendor, service, status]) => (
                <li className="flex items-center gap-2 py-2.5 first:pt-0 last:pb-0" key={vendor}>
                  <div className="font-medium">
                    {vendor}
                    <span className="hidden text-xs font-normal text-muted lg:block">
                      {service}
                    </span>
                  </div>
                  <Status>{status}</Status>
                </li>
              ))}
            </ul>
          </Feature>
          <Feature
            title="Wedding Memories"
            description="Collect and share your favourite moments privately."
            className="bg-ivory lg:col-span-6"
          >
            <div className="mb-4 hidden items-center justify-between gap-2 lg:flex">
              Aarav &amp; Meera · Private Gallery{" "}
              <span className="text-xs text-muted">Link-only access</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {photos.map((photo) => (
                <div key={photo.src} className="relative h-24 sm:h-32">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(min-width: 768px) 160px, 28vw"
                    className="rounded-[10px] object-cover"
                  />
                </div>
              ))}
            </div>
          </Feature>
        </div>
      </div>
    </section>
  );
}
