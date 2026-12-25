import { RotateCcw, Volume2 } from 'lucide-react';
import { SessionSummary as SessionSummaryType } from '../types';
import { speakWord } from '../lib/sound';

const VICTORY_EMBLEM_SRC = '/src/assets/images/victory_laurel_emblem_1798194977093.jpg';

interface SessionSummaryProps {
  summary: SessionSummaryType;
  bestScore: number;
  onPlayAgain: () => void;
  onViewHistory: () => void;
}

export function SessionSummary({
  summary,
  bestScore,
  onPlayAgain,
  onViewHistory,
}: SessionSummaryProps) {
  const accuracy = Math.round((summary.solvedCount / summary.totalRounds) * 100);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <section className="animate-gwc-fade-up rounded-lg border border-[#DFE2DC] bg-white p-6 sm:p-10">
        <div className="mb-8 flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-center sm:text-left">
            <p className="mb-2 text-xs font-semibold text-[#14532D]">Session Complete</p>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#181A1B] sm:text-4xl">
              Final Score:{' '}
              <span className="font-mono tabular-nums">{summary.finalScore}</span>
            </h1>
            <p className="mt-2 text-sm text-[#5A6165]">
              {summary.finalScore >= bestScore
                ? 'New personal best across your saved sessions.'
                : `Personal best: ${bestScore} points.`}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3 sm:justify-start">
              <button
                type="button"
                onClick={onPlayAgain}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#14532D] px-6 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#0F3F22]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Play Again
              </button>
              <button
                type="button"
                onClick={onViewHistory}
                className="min-h-[44px] rounded-md border border-[#C7CCC3] bg-white px-5 py-2.5 text-sm font-medium text-[#181A1B] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F5F6F4]"
              >
                View History
              </button>
            </div>
          </div>

          <div className="h-36 w-36 shrink-0 overflow-hidden rounded-lg border border-[#DFE2DC] bg-[#F5F6F4] sm:h-40 sm:w-40">
            <img
              src={VICTORY_EMBLEM_SRC}
              alt="Botanical laurel emblem framing an open book"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <hr className="mb-6 border-[#DFE2DC]" />

        <div className="mb-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
          <div>
            <p className="text-xs text-[#5A6165]">Words Solved</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#181A1B] tabular-nums">
              {summary.solvedCount} / {summary.totalRounds}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6165]">Accuracy</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#181A1B] tabular-nums">
              {accuracy}%
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6165]">Wrong Attempts</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#181A1B] tabular-nums">
              {summary.wrongAttemptsTotal}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5A6165]">Hints Used</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-[#181A1B] tabular-nums">
              {summary.hintsUsedTotal}
            </p>
          </div>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold text-[#181A1B]">Round Breakdown</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#DFE2DC] text-xs font-medium text-[#5A6165]">
                  <th className="py-2.5 pr-4">#</th>
                  <th className="py-2.5 pr-4">Word</th>
                  <th className="py-2.5 pr-4">Thai Translation</th>
                  <th className="py-2.5 pr-4 text-right">Wrong</th>
                  <th className="py-2.5 pr-4 text-right">Hints</th>
                  <th className="py-2.5 text-right">Score</th>
                </tr>
              </thead>
              <tbody>
                {summary.rounds.map((r, i) => (
                  <tr key={i} className="border-b border-[#ECEEE9] last:border-b-0">
                    <td className="py-3 pr-4 font-mono text-xs text-[#5A6165] tabular-nums">
                      {i + 1}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[#181A1B]">{r.word}</span>
                        <button
                          type="button"
                          onClick={() => speakWord(r.word)}
                          aria-label={`Pronounce ${r.word}`}
                          className="text-[#5A6165] transition-colors hover:text-[#14532D]"
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                    <td className="font-thai py-3 pr-4 text-[#5A6165]">{r.thai}</td>
                    <td className="py-3 pr-4 text-right font-mono text-xs text-[#5A6165] tabular-nums">
                      {r.wrongAttempts}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-xs text-[#5A6165] tabular-nums">
                      {r.hintsUsed}
                    </td>
                    <td
                      className={`py-3 text-right font-mono text-xs font-semibold tabular-nums ${
                        !r.solved
                          ? 'text-[#5A6165]'
                          : r.scoreDelta >= 0
                            ? 'text-[#14532D]'
                            : 'text-[#991B1B]'
                      }`}
                    >
                      {!r.solved
                        ? 'Skipped'
                        : `${r.scoreDelta >= 0 ? '+' : ''}${r.scoreDelta}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
