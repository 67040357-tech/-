import { Trash2 } from 'lucide-react';
import { SessionSummary } from '../types';

interface HistoryViewProps {
  history: SessionSummary[];
  onClearHistory: () => void;
  onStartPlaying: () => void;
}

export function HistoryView({ history, onClearHistory, onStartPlaying }: HistoryViewProps) {
  const bestScore = history.length > 0 ? Math.max(...history.map((s) => s.finalScore)) : 0;
  const avgScore =
    history.length > 0
      ? Math.round(history.reduce((sum, s) => sum + s.finalScore, 0) / history.length)
      : 0;
  const totalSolved = history.reduce((sum, s) => sum + s.solvedCount, 0);

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#181A1B]">
            Session History
          </h1>
          <p className="mt-1 text-sm text-[#5A6165]">
            Your completed 10-word games saved locally in this browser.
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#C7CCC3] bg-white px-3.5 text-xs font-medium text-[#5A6165] whitespace-nowrap shrink-0 transition-colors hover:border-[#991B1B] hover:text-[#991B1B]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear History
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <section className="rounded-lg border border-[#DFE2DC] bg-white px-6 py-16 text-center">
          <p className="text-base font-medium text-[#181A1B]">No completed sessions yet</p>
          <p className="mt-2 text-sm text-[#5A6165]">
            Finish a 10-word challenge to record your score and track progress.
          </p>
          <button
            type="button"
            onClick={onStartPlaying}
            className="mt-6 min-h-[44px] rounded-md bg-[#14532D] px-6 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#0F3F22]"
          >
            Play Current Round
          </button>
        </section>
      ) : (
        <div className="space-y-6">
          <section className="grid grid-cols-3 gap-6 rounded-lg border border-[#DFE2DC] bg-white p-6">
            <div>
              <p className="text-xs text-[#5A6165]">Best Score</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#14532D] tabular-nums">
                {bestScore}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A6165]">Average Score</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#181A1B] tabular-nums">
                {avgScore}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A6165]">Total Solved</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#181A1B] tabular-nums">
                {totalSolved}
              </p>
            </div>
          </section>

          <section className="overflow-hidden rounded-lg border border-[#DFE2DC] bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DFE2DC] bg-[#FAFBF9] text-xs font-medium text-[#5A6165]">
                    <th className="px-5 py-3">Completed</th>
                    <th className="px-5 py-3 text-right">Score</th>
                    <th className="px-5 py-3 text-right">Solved</th>
                    <th className="px-5 py-3 text-right">Wrong</th>
                    <th className="px-5 py-3 text-right">Hints</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((session) => (
                    <tr
                      key={session.id}
                      className="border-b border-[#ECEEE9] last:border-b-0"
                    >
                      <td className="px-5 py-3 text-[#5A6165] tabular-nums">
                        {new Date(session.completedAt).toLocaleString(undefined, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-semibold text-[#181A1B] tabular-nums">
                        {session.finalScore}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-[#5A6165] tabular-nums">
                        {session.solvedCount} / {session.totalRounds}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-[#5A6165] tabular-nums">
                        {session.wrongAttemptsTotal}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-[#5A6165] tabular-nums">
                        {session.hintsUsedTotal}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
