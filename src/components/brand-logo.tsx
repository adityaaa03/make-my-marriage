export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-semibold tracking-tight ${compact ? "text-sm" : "text-[15px] sm:text-lg"}`}
    >
      <svg
        className={compact ? "size-5" : "size-6 sm:size-7"}
        viewBox="0 0 28 28"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 21V9.5C4 8.11929 5.11929 7 6.5 7C7.35 7 8.14 7.43 8.6 8.15L14 16.5L19.4 8.15C19.86 7.43 20.65 7 21.5 7C22.8807 7 24 8.11929 24 9.5V21M8.5 21V13.5L14 21L19.5 13.5V21" />
      </svg>
      Make My Marriage
    </span>
  );
}
