export default function WalletQRLoading() {
  return (
    <main className="min-h-dvh bg-k-bg flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-xs text-center animate-pulse">
        <div className="h-3 w-32 bg-k-bg3 rounded mx-auto mb-2" />
        <div className="h-6 w-40 bg-k-bg3 rounded mx-auto mb-6" />
        <div className="bg-k-bg2 border border-k-border rounded-lg p-6">
          <div className="h-1 bg-k-accent mb-6 -mx-6 -mt-6 rounded-t-lg" />
          <div className="w-56 h-56 bg-k-bg3 rounded-lg mx-auto" />
          <div className="h-3 w-24 bg-k-bg3 rounded mx-auto mt-4" />
        </div>
        <div className="h-3 w-52 bg-k-bg3 rounded mx-auto mt-6" />
      </div>
    </main>
  )
}
