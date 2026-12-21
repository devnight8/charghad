export default function Loading() {
  return (
    <main
      className="flex min-h-[60vh] items-center justify-center bg-[#FAFAF9] px-4 py-16"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl border border-stone-200 bg-white px-6 py-8 text-center shadow-sm">
        <span className="charghad-loading-spinner relative flex h-12 w-12 items-center justify-center rounded-full border-4 border-pink-100 border-t-brand" role="status">
          <span className="h-2.5 w-2.5 rounded-full bg-brand" />
        </span>
        <div>
          <p className="text-sm font-extrabold text-stone-800">در حال بارگذاری</p>
          <p className="mt-1 text-xs text-stone-500">صفحه در حال آماده شدن است...</p>
        </div>
      </div>
    </main>
  );
}
