export default function App() {
  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-lg p-8 space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-800">
            Tailwind is working! 🎉
          </h1>
          <span className="text-xs font-semibold bg-green-100 text-green-700 px-3 py-1 rounded-full">
            OK
          </span>
        </div>

        <p className="text-slate-600 leading-relaxed">
          If this card has rounded corners, a shadow, and a light gray page
          background, your Tailwind setup is correct.
        </p>

        {/* Color swatches */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="h-16 rounded-lg bg-sky-500 flex items-end p-2">
            <span className="text-white text-xs font-medium">sky-500</span>
          </div>
          <div className="h-16 rounded-lg bg-emerald-500 flex items-end p-2">
            <span className="text-white text-xs font-medium">emerald-500</span>
          </div>
          <div className="h-16 rounded-lg bg-amber-500 flex items-end p-2">
            <span className="text-white text-xs font-medium">amber-500</span>
          </div>
          <div className="h-16 rounded-lg bg-rose-500 flex items-end p-2">
            <span className="text-white text-xs font-medium">rose-500</span>
          </div>
        </div>

        {/* Buttons with hover states */}
        <div className="flex flex-wrap gap-3">
          <button className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2 rounded-lg transition-colors">
            Primary
          </button>
          <button className="bg-white hover:bg-slate-50 text-slate-700 font-medium px-4 py-2 rounded-lg border border-slate-300 transition-colors">
            Secondary
          </button>
        </div>

        {/* Input */}
        <input
          type="text"
          placeholder="Type something…"
          className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />

      </div>
    </div>
  );
}