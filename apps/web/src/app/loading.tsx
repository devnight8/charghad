export default function Loading() {
  return (
    <main className="relative min-h-[60vh] bg-[#FAFAF9]" aria-live="polite" aria-busy="true">
      <div className="charghad-loading-bar" aria-hidden="true" />
      <div className="flex min-h-[60vh] items-center justify-center">
        <span className="charghad-loading-dot" role="status" aria-label="در حال بارگذاری" />
      </div>
    </main>
  );
}
