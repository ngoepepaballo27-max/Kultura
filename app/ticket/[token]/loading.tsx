export default function TicketLoading() {
  return (
    <main className="min-h-dvh bg-k-bg flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="k-card overflow-hidden animate-pulse">
          {/* Top stripe */}
          <div className="h-1 bg-k-accent" />

          <div className="p-8">
            {/* Logo placeholder */}
            <div className="h-8 w-32 bg-k-bg3 rounded mb-2" />
            <div className="h-3 w-48 bg-k-bg3 rounded mb-8" />

            {/* QR placeholder */}
            <div className="flex justify-center mb-8">
              <div className="w-60 h-60 bg-k-bg3 rounded-lg" />
            </div>

            {/* Divider */}
            <div className="flex items-center gap-3 my-6">
              <div className="flex-1 border-t border-dashed border-k-border" />
              <div className="w-2 h-2 rounded-full bg-k-bg3 border border-k-border" />
              <div className="flex-1 border-t border-dashed border-k-border" />
            </div>

            {/* Info placeholders */}
            <div className="space-y-5">
              <div>
                <div className="h-2.5 w-12 bg-k-bg3 rounded mb-2" />
                <div className="h-5 w-40 bg-k-bg3 rounded" />
              </div>
              <div>
                <div className="h-2.5 w-12 bg-k-bg3 rounded mb-2" />
                <div className="h-4 w-32 bg-k-bg3 rounded" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="h-2.5 w-10 bg-k-bg3 rounded mb-2" />
                  <div className="h-4 w-24 bg-k-bg3 rounded" />
                </div>
                <div>
                  <div className="h-2.5 w-10 bg-k-bg3 rounded mb-2" />
                  <div className="h-4 w-20 bg-k-bg3 rounded" />
                </div>
              </div>
            </div>
          </div>

          <div className="h-1 bg-k-accent" />
        </div>

        <div className="mt-6 flex justify-center">
          <div className="h-3 w-56 bg-k-bg3 rounded animate-pulse" />
        </div>
      </div>
    </main>
  )
}
