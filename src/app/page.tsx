'use client';

import { useState, FormEvent } from 'react';

interface Takeaway {
  heading: string;
  detail: string;
}

interface SummaryResult {
  title: string;
  domain: string;
  url: string;
  overview: string;
  takeaways: Takeaway[];
}

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SummaryResult | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setCopied(false);

    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to summarize the webpage.');
      }

      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    const text = `${result.title}\n\nOverview:\n${result.overview}\n\nKey Takeaways:\n${result.takeaways
      .map((t, i) => `${i + 1}. ${t.heading}: ${t.detail}`)
      .join('\n')}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Minimal Header */}
      <header className="border-b border-[#E5E4DF] bg-[#FAF9F6]/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-[#111111]" />
            <span className="font-semibold tracking-tight text-sm text-[#111111]">
              brief.ai
            </span>
          </div>
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#6E6D68]">
            Web Extraction & Synthesis
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-14 sm:py-20">
        {/* Hero Section */}
        <section className="mb-10">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#6E6D68] mb-3">
            00. URL TO BRIEF
          </p>
          <h1 className="text-3xl sm:text-[42px] font-semibold tracking-[-0.03em] leading-[1.12] text-[#111111]">
            Turn any webpage into a clear, structured brief.
          </h1>
          <p className="mt-4 text-base sm:text-[17px] text-[#575651] leading-relaxed max-w-2xl">
            Paste a public article, documentation page, or profile URL. We extract the core text and synthesize the key points automatically.
          </p>
        </section>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="mb-12">
          <div className="flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl bg-white border border-[#E5E4DF] shadow-[0_1px_3px_rgba(0,0,0,0.03)] focus-within:border-[#111111] transition-colors">
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://en.wikipedia.org/wiki/..."
              required
              disabled={loading}
              className="flex-1 bg-transparent px-3.5 py-2.5 text-[15px] text-[#111111] placeholder:text-[#9C9A93] focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="rounded-xl bg-[#111111] px-6 py-2.5 text-sm font-medium text-[#FAF9F6] hover:bg-[#2A2A2A] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 transition-all cursor-pointer shrink-0"
            >
              {loading ? 'Processing...' : 'Summarize →'}
            </button>
          </div>
        </form>

        {/* Loading State */}
        {loading && (
          <div className="rounded-2xl border border-[#E5E4DF] bg-white p-10 text-center">
            <div className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[#111111] border-r-transparent mb-3" />
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#6E6D68]">
              Loading... Extracting content & synthesizing brief
            </p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50/70 p-5 text-red-900">
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-red-600 mb-1">
              Extraction Error
            </p>
            <p className="text-sm leading-relaxed">{error}</p>
          </div>
        )}

        {/* Structured Result Card */}
        {result && (
          <article className="rounded-2xl border border-[#E5E4DF] bg-white shadow-[0_2px_12px_rgba(0,0,0,0.03)] overflow-hidden">
            {/* Document Header */}
            <div className="px-6 sm:px-8 py-6 border-b border-[#E5E4DF] flex flex-col sm:flex-row sm:items-start justify-between gap-4 bg-[#FCFBF9]">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="inline-block px-2 py-0.5 rounded-md bg-[#F2F1EC] font-mono text-[11px] text-[#575651]">
                    {result.domain}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[#111111] leading-snug">
                  {result.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleCopy}
                className="self-start shrink-0 rounded-lg border border-[#E5E4DF] bg-white px-3 py-1.5 font-mono text-xs text-[#3D3C38] hover:border-[#111111] hover:text-[#111111] transition-colors cursor-pointer"
              >
                {copied ? 'Copied ✓' : 'Copy brief'}
              </button>
            </div>

            {/* 01. Overview */}
            <div className="px-6 sm:px-8 py-7 border-b border-[#E5E4DF]">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#6E6D68] mb-3">
                01. OVERVIEW
              </p>
              <p className="text-[16px] sm:text-[17px] text-[#222220] leading-[1.7] font-normal">
                {result.overview}
              </p>
            </div>

            {/* 02. Key Takeaways */}
            <div className="px-6 sm:px-8 py-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#6E6D68] mb-5">
                02. KEY TAKEAWAYS
              </p>

              <div className="divide-y divide-[#EFECE6]">
                {result.takeaways.map((item, idx) => (
                  <div
                    key={idx}
                    className="py-4 first:pt-0 last:pb-0 flex gap-4 sm:gap-5 items-start"
                  >
                    <span className="font-mono text-xs text-[#8C8A82] pt-1 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <h3 className="text-[15px] font-semibold text-[#111111] tracking-[-0.01em] mb-1">
                        {item.heading}
                      </h3>
                      <p className="text-[14.5px] text-[#52514C] leading-[1.65]">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </article>
        )}
      </main>
    </div>
  );
}