import { ArrowRight } from 'lucide-react';
import {
  CORRECT_POINTS,
  HINT_POINTS,
  MAX_HINTS,
  SESSION_LENGTH,
  STARTING_SCORE,
  WRONG_POINTS,
} from '../lib/wordUtils';

const DESK_HERO_SRC = '/src/assets/images/editorial_dictionary_desk_1798194976952.jpg';

interface HowToPlayViewProps {
  totalWords: number;
  onStartPlaying: () => void;
}

export function HowToPlayView({ totalWords, onStartPlaying }: HowToPlayViewProps) {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <section className="animate-gwc-fade-up overflow-hidden rounded-lg border border-[#DFE2DC] bg-white">
        <div className="grid items-stretch lg:grid-cols-2">
          <div className="flex flex-col justify-center p-6 sm:p-10">
            <p className="mb-2 text-xs font-semibold text-[#14532D]">How to Play</p>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#181A1B] sm:text-4xl [text-wrap:balance]">
              The Gemini Word Challenge
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#5A6165] sm:text-base">
              Each session draws {SESSION_LENGTH} random words from a curated bank of{' '}
              <span className="font-mono tabular-nums text-[#181A1B]">{totalWords}</span>{' '}
              English-Thai vocabulary entries. Read both definitions, complete the missing
              letters, and unlock a custom illustration with every correct answer.
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={onStartPlaying}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#14532D] px-6 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#0F3F22]"
              >
                <span>Return to Game</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="relative min-h-[220px] bg-[#ECEEE9] lg:min-h-full">
            <img
              src={DESK_HERO_SRC}
              alt="Open dictionary and fountain pen on a minimalist grey stone desk"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <hr className="border-[#DFE2DC]" />

        <div className="grid gap-8 p-6 sm:grid-cols-2 sm:p-10">
          <div>
            <h2 className="mb-4 font-display text-lg font-semibold text-[#181A1B]">
              Scoring System
            </h2>
            <table className="w-full border-collapse text-sm">
              <tbody>
                <tr className="border-b border-[#ECEEE9]">
                  <td className="py-2.5 text-[#5A6165]">Starting score</td>
                  <td className="py-2.5 text-right font-mono font-semibold text-[#181A1B] tabular-nums">
                    {STARTING_SCORE}
                  </td>
                </tr>
                <tr className="border-b border-[#ECEEE9]">
                  <td className="py-2.5 text-[#5A6165]">Correct answer</td>
                  <td className="py-2.5 text-right font-mono font-semibold text-[#14532D] tabular-nums">
                    +{CORRECT_POINTS}
                  </td>
                </tr>
                <tr className="border-b border-[#ECEEE9]">
                  <td className="py-2.5 text-[#5A6165]">Incorrect guess</td>
                  <td className="py-2.5 text-right font-mono font-semibold text-[#991B1B] tabular-nums">
                    {WRONG_POINTS}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 text-[#5A6165]">
                    Unveil a Letter ({MAX_HINTS} per session)
                  </td>
                  <td className="py-2.5 text-right font-mono font-semibold text-[#B45309] tabular-nums">
                    {HINT_POINTS}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div>
            <h2 className="mb-4 font-display text-lg font-semibold text-[#181A1B]">
              Word Masking Rules
            </h2>
            <div className="space-y-4 text-sm text-[#5A6165]">
              <div>
                <p className="font-medium text-[#181A1B]">Short words (up to 5 letters)</p>
                <p className="mt-1">
                  2 hint letters shown initially. For example:{' '}
                  <span className="font-mono font-semibold text-[#181A1B]">A _ K</span> for Ask.
                </p>
              </div>
              <div>
                <p className="font-medium text-[#181A1B]">Long words (more than 5 letters)</p>
                <p className="mt-1">
                  3 hint letters shown initially. For example:{' '}
                  <span className="font-mono font-semibold text-[#181A1B]">A N _ _ _ R</span> for
                  Answer.
                </p>
              </div>
              <div>
                <p className="font-medium text-[#181A1B]">Unveil a Letter hint</p>
                <p className="mt-1">
                  Reveals the next blank letter from left to right. Up to {MAX_HINTS} uses per
                  10-word session.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
