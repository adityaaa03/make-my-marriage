import {
  BriefcaseBusiness,
  CalendarDays,
  CircleCheck,
  Globe,
  Images,
  IndianRupee,
  LayoutDashboard,
  Send,
  Settings,
  Sparkles,
  SquareCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ceremonies, expenses, mobileCeremonies, rsvp } from "../_data/wedding-preview";

const sidebar = [
  ["Overview", LayoutDashboard],
  ["Events", CalendarDays],
  ["Guests & RSVP", Users],
  ["Expenses", IndianRupee],
  ["Tasks", SquareCheck],
  ["Vendors", BriefcaseBusiness],
  ["Wedding Website", Globe],
  ["Gallery", Images],
  ["Settings", Settings],
] as const;

const metrics = [
  ["Wedding Events", "6", Sparkles],
  ["Invited Families", "248", Users],
  ["Invitations Sent", "220", Send],
  ["Tasks Completed", "18/24", CircleCheck],
] as const;

function Sidebar() {
  return (
    <div className="hidden flex-col justify-between border-r border-line bg-ivory/60 p-6 text-forest lg:flex">
      <div>
        <div className="px-2">
          <BrandLogo compact />
        </div>
        <ul className="mt-6 space-y-1 text-sm font-medium text-muted">
          {sidebar.map(([label, Icon]) => (
            <li
              key={label}
              className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 first:bg-sage first:text-forest"
            >
              <Icon size={16} strokeWidth={1.5} aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex items-center justify-between border-t border-line px-2 pt-4 text-sm text-muted">
        Shared Workspace
        <span className="size-2 rounded-full bg-forest" />
      </div>
    </div>
  );
}

function UpcomingEvents() {
  return (
    <div className="rounded-2xl border border-line p-4 xl:p-6">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="font-semibold md:text-lg">Upcoming Events</h3>
        <span className="text-xs text-muted sm:text-sm">
          <span className="md:hidden">Confirmed</span>
          <span className="hidden md:inline">{ceremonies.length} ceremonies</span>
        </span>
      </div>
      <ul className="divide-y divide-line">
        {ceremonies.map((event) => (
          <li
            key={event.name}
            className={`items-center justify-between gap-1 py-3 last:pb-0 md:gap-3 ${mobileCeremonies.includes(event) ? "flex" : "hidden md:flex"}`}
          >
            <span className="flex items-center font-medium md:flex-1">
              <span className="mr-2 hidden size-2 rounded-full bg-champagne md:block" />
              {event.name}
            </span>
            <span className="text-muted">
              <span className="md:hidden">· </span>
              {event.day} Feb
            </span>
            <span className="ml-auto text-right text-muted md:min-w-32">
              {event.people} <span className="hidden md:inline">confirmed </span>guests
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function RsvpOverview() {
  return (
    <div className="rounded-2xl border border-line p-4 xl:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <h3 className="font-semibold md:text-base xl:text-lg">RSVP Overview</h3>
        <span className="text-xs text-muted">
          {rsvp.ceremony.name} · {rsvp.ceremony.day} Feb
        </span>
      </div>
      <p className="mt-3">
        {rsvp.attending} of {rsvp.invited} parties attending
      </p>
      <div aria-hidden className="my-2.5 flex h-2 gap-0.5 overflow-hidden rounded-full">
        <span className="bg-forest" style={{ flex: rsvp.attending }} />
        <span className="bg-sage" style={{ flex: rsvp.pending }} />
        <span className="bg-line" style={{ flex: rsvp.declined }} />
      </div>
      <p className="hidden text-xs text-muted md:block">
        {rsvp.pending} pending · {rsvp.declined} declined
      </p>
      <p className="mt-2 font-semibold text-forest">{rsvp.ceremony.people} confirmed guests</p>
    </div>
  );
}

export function DashboardPreview() {
  return (
    <section
      aria-label="Example wedding dashboard"
      className="relative isolate mx-auto mt-8 max-w-[1080px] text-[13px] tabular-nums sm:mt-14 sm:text-sm"
    >
      <div className="absolute -inset-6 -z-10 rounded-3xl bg-sage/55 blur-2xl" />
      <div className="grid overflow-hidden rounded-3xl border border-line bg-white shadow-preview lg:grid-cols-[1fr_3fr]">
        <Sidebar />
        <div className="flex min-w-0 flex-col gap-4 p-4 sm:gap-6 sm:p-6 xl:p-8">
          <div className="flex items-center justify-between gap-2 border-b border-line pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 sm:gap-4">
                <h2 className="font-display text-[2rem] leading-tight text-forest sm:text-[2.5rem]">
                  Aarav &amp; Meera
                </h2>
                <span className="rounded-full bg-sage px-2 py-1 text-xs font-semibold text-forest">
                  Sample wedding
                </span>
              </div>
              <p className="mt-1 text-muted">
                15 February 2027 · Udaipur<span className="hidden sm:inline">, Rajasthan</span>
              </p>
            </div>
            <div className="hidden items-center gap-4 md:flex">
              <div className="flex -space-x-2 text-xs font-semibold text-forest">
                {["A", "M", "RK", "+3"].map((initials) => (
                  <span
                    key={initials}
                    className="grid size-8 place-items-center rounded-full border-2 border-white bg-sage first:bg-forest first:text-white last:bg-ivory nth-3:bg-champagne/40"
                  >
                    {initials}
                  </span>
                ))}
              </div>
              <span className="flex items-center gap-2 rounded-[10px] border border-line px-3 py-2 text-forest">
                <UserPlus size={16} aria-hidden />
                Invite Family
              </span>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:gap-4">
            {metrics.map(([label, value, Icon]) => (
              <div
                key={label}
                className="rounded-2xl border border-line bg-ivory p-3 nth-[n+3]:hidden md:nth-[n+3]:block xl:p-4"
              >
                <dt className="flex items-center justify-between gap-1 text-xs leading-5 text-muted xl:text-[13px]">
                  {label}
                  <Icon aria-hidden size={15} className="hidden shrink-0 text-forest xl:block" />
                </dt>
                <dd className="mt-1 text-2xl font-semibold text-forest">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-4 md:grid-cols-[7fr_5fr]">
            <UpcomingEvents />
            <div className="space-y-4">
              <RsvpOverview />
              <div className="hidden rounded-2xl border border-line p-4 md:block xl:p-6">
                <h3 className="flex flex-wrap items-center justify-between gap-1 font-semibold">
                  Expense Overview <span className="text-forest">{expenses.total}</span>
                </h3>
                <div className="my-3 h-2 overflow-hidden rounded-full bg-champagne">
                  <div className="h-full w-[53%] bg-forest" />
                </div>
                <p className="text-muted">Bride’s family · {expenses.bride}</p>
                <p className="mt-1 text-muted">Groom’s family · {expenses.groom}</p>
              </div>
            </div>
          </div>
          <div className="rounded-2xl border border-line bg-ivory/50 p-4 md:flex md:items-center md:gap-6 xl:p-6">
            <h3 className="mb-3 shrink-0 font-semibold md:mb-0">Upcoming Tasks</h3>
            <ul className="flex flex-1 flex-col gap-3 md:flex-row md:flex-wrap md:justify-end md:gap-x-6">
              {[
                ["Confirm catering menu", "M"],
                ["Finalize guest list", "A"],
                ["Review photography arrangements", "R"],
              ].map(([task, initial]) => (
                <li key={task} className="flex items-center gap-2 last:hidden md:last:flex">
                  <span className="hidden size-4 rounded border border-forest/40 bg-white md:block" />
                  {task}
                  <span className="ml-auto grid size-5 place-items-center rounded-full bg-sage text-xs text-forest">
                    {initial}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
