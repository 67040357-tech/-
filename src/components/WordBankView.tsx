import { useMemo, useState } from 'react';
import { Eye, EyeOff, Search, Volume2 } from 'lucide-react';
import { VocabEntry } from '../types';
import { speakWord } from '../lib/sound';

interface WordBankViewProps {
  words: VocabEntry[];
}

const LETTERS = ['ALL', ...'ABCDEFGHIJKLMNOPQRSTUVXYZ'.split('')];

export function WordBankView({ words }: WordBankViewProps) {
  const [query, setQuery] = useState('');
  const [activeLetter, setActiveLetter] = useState('ALL');
  const [hideThai, setHideThai] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return words.filter((item) => {
      if (activeLetter !== 'ALL' && !item.word.toUpperCase().startsWith(activeLetter)) {
        return false;
      }
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.thai.toLowerCase().includes(q) ||
        (item.note?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [words, query, activeLetter]);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#181A1B]">
            Word Bank
          </h1>
          <p className="mt-1 text-sm text-[#5A6165]">
            <span className="font-mono tabular-nums">{filtered.length}</span> of{' '}
            <span className="font-mono tabular-nums">{words.length}</span> vocabulary entries
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6165]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search English or Thai..."
              className="h-10 w-60 rounded-md border border-[#C7CCC3] bg-white pl-9 pr-3 text-sm text-[#181A1B] placeholder:text-[#8E9599] focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setHideThai((v) => !v)}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#C7CCC3] bg-white px-4 text-xs font-medium text-[#181A1B] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F5F6F4]"
          >
            {hideThai ? (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {hideThai ? 'Show Thai' : 'Hide Thai'}
          </button>
        </div>
      </div>

      {/* Letter filter strip */}
      <div className="mb-6 flex flex-wrap items-center gap-1 rounded-md border border-[#DFE2DC] bg-white p-1.5">
        {LETTERS.map((letter) => {
          const active = activeLetter === letter;
          return (
            <button
              key={letter}
              type="button"
              onClick={() => setActiveLetter(letter)}
              className={`min-w-[32px] rounded px-2 py-1 font-mono text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#14532D] text-white'
                  : 'text-[#5A6165] hover:bg-[#ECEEE9] hover:text-[#181A1B]'
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>

      <section className="overflow-hidden rounded-lg border border-[#DFE2DC] bg-white">
        {filtered.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-[#5A6165]">
            No vocabulary words match your search.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#DFE2DC] bg-[#FAFBF9] text-xs font-medium text-[#5A6165]">
                  <th className="px-5 py-3">English Word</th>
                  <th className="px-5 py-3">Official Thai Translation</th>
                  <th className="px-5 py-3 text-right">Letters</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr
                    key={item.word}
                    className="border-b border-[#ECEEE9] last:border-b-0 hover:bg-[#FAFBF9]"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="font-medium text-[#181A1B]">{item.word}</span>
                        <button
                          type="button"
                          onClick={() => speakWord(item.word)}
                          aria-label={`Pronounce ${item.word}`}
                          className="text-[#8E9599] transition-colors hover:text-[#14532D]"
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        {item.note && (
                          <span className="text-xs text-[#8E9599]">· {item.note}</span>
                        )}
                      </div>
                    </td>
                    <td className="font-thai px-5 py-3 text-[#5A6165]">
                      {hideThai ? (
                        <span className="text-xs text-[#A3AAA6]">Hidden for study</span>
                      ) : (
                        item.thai
                      )}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs text-[#5A6165] tabular-nums">
                      {item.word.replace(/[^a-zA-Z]/g, '').length}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
