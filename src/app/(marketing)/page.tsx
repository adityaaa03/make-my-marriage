export default function HomePage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center px-5 py-12 text-center">
      <svg
        aria-hidden="true"
        viewBox="0 0 96 56"
        className="mb-6 w-20 sm:w-24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="37" cy="34" r="18" />
        <circle cx="59" cy="34" r="18" />
        <path d="M48 2q0 8-6 8 6 0 6 8 0-8 6-8-6 0-6-8Z" fill="currentColor" />
        <path d="m32 5 3 5M64 5l-3 5" />
      </svg>
      <h1 className="font-serif text-[clamp(2.25rem,10vw,6rem)] leading-tight tracking-[-0.045em]">
        Make My Marriage
      </h1>
      <p className="mt-3 text-balance text-base leading-relaxed sm:text-xl">
        Make room for the moments that matter.
      </p>
    </main>
  );
}
