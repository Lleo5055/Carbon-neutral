// app/page.tsx
import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="max-w-4xl w-full space-y-8">
        {/* Hero */}
        <section className="rounded-2xl bg-white border border-slate-200 shadow-sm px-8 py-8 md:py-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500">
            UAE / GCC · SME Carbon Reporting
          </p>

          <div className="mt-3 max-w-2xl space-y-3">
            <h1 className="text-2xl md:text-3xl font-semibold text-slate-900">
              Carbon reporting for businesses
            </h1>
            <p className="text-sm md:text-base text-slate-600">
              Log monthly electricity, fuel and refrigerant usage and download a
              clean CO₂e report that works for banks, tenders and investors in
              the UAE and GCC.
            </p>
          </div>

          {/* CTAs */}
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
            <Link
              href="/login"
              className="inline-flex flex-1 items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow hover:bg-blue-700"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex flex-1 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-white"
            >
              Create free account
            </Link>
          </div>
        </section>

        {/* Feature highlights */}
        <section className="grid md:grid-cols-3 gap-4">
          <article className="rounded-xl bg-white border border-slate-200 shadow-sm px-5 py-5">
            <h2 className="text-sm font-semibold text-slate-900">
              Built for SMEs
            </h2>
            <p className="mt-2 text-sm leading-snug text-slate-600">
              Monthly logging instead of complex enterprise tools. Perfect for
              small and mid-sized UAE / GCC businesses.
            </p>
          </article>

          <article className="rounded-xl bg-white border border-slate-200 shadow-sm px-5 py-5">
            <h2 className="text-sm font-semibold text-slate-900">
              UAE-aligned factors
            </h2>
            <p className="mt-2 text-sm leading-snug text-slate-600">
              Uses UAE-relevant grid and fuel emission factors with transparent
              assumptions, so your numbers make sense locally.
            </p>
          </article>

          <article className="rounded-xl bg-white border border-slate-200 shadow-sm px-5 py-5">
            <h2 className="text-sm font-semibold text-slate-900">
              Instant PDF reports
            </h2>
            <p className="mt-2 text-sm leading-snug text-slate-600">
              Generate a clean emissions report you can share with banks,
              auditors or clients in a couple of clicks.
            </p>
          </article>
        </section>
      </div>
    </main>
  );
}
