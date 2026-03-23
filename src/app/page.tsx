export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f8f8f5] text-neutral-900">
      {/* Background glow */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-0 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-white/70 blur-3xl" />
        <div className="absolute bottom-0 left-1/2 h-[300px] w-[300px] -translate-x-1/2 rounded-full bg-neutral-200/50 blur-3xl" />
      </div>

      {/* Logo */}
      <div className="absolute left-6 top-6 z-10">
        <div className="rounded-full border border-black/10 bg-white/80 px-4 py-2 text-sm font-medium tracking-tight shadow-sm backdrop-blur">
          To Do List
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl items-center justify-center px-6">
        <section className="w-full max-w-2xl rounded-[32px] border border-black/8 bg-white/80 px-8 py-14 text-center shadow-[0_10px_40px_rgba(0,0,0,0.06)] backdrop-blur md:px-14 md:py-20">


          {/* Title */}
          <h1 className="text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
            Less Mess <span className="block text-neutral-400">More Done </span>
          </h1>



          {/* Buttons */}
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <a
              href="/login"
              className="inline-flex items-center justify-center rounded-2xl bg-neutral-900 px-6 py-3 text-sm font-medium text-white transition hover:opacity-90"
            >
              Get Started
            </a>

            <a
              href="/app"
              className="inline-flex items-center justify-center rounded-2xl border border-neutral-300 bg-white px-6 py-3 text-sm font-medium text-neutral-900 transition hover:bg-neutral-50"
            >
              Go to App
            </a>
          </div>

          {/* Bottom tagline */}
          <p className="mt-10 text-xs tracking-wide text-neutral-400">
            A simple way to stay focused every day.
          </p>
        </section>
      </div>
    </main>
  );
}