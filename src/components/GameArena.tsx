import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  RoundRecord,
  ScoreDeltaNotice,
  VectorIllustration,
  VocabEntry,
  WordClue,
} from '../types';
import {
  buildPrefilledChars,
  CORRECT_POINTS,
  countLetters,
  getNextHiddenIndex,
  HINT_POINTS,
  isGuessCorrect,
  MAX_HINTS,
  SESSION_LENGTH,
  WRONG_POINTS,
} from '../lib/wordUtils';
import {
  playCorrectSound,
  playHintChime,
  playKeyTick,
  playWrongSound,
  speakWord,
} from '../lib/sound';
import { LetterTiles } from './LetterTiles';
import { VectorArtwork } from './VectorArtwork';

interface GameArenaProps {
  roundIndex: number;
  rounds: RoundRecord[];
  score: number;
  hintsLeft: number;
  muted: boolean;
  onToggleMute: () => void;
  onUpdateRound: (index: number, updater: (prev: RoundRecord) => RoundRecord) => void;
  onScoreChange: (delta: number, label: string) => void;
  onConsumeHint: () => void;
  onNextRound: () => void;
  scoreNotice: ScoreDeltaNotice | null;
}

export function GameArena({
  roundIndex,
  rounds,
  score,
  hintsLeft,
  muted,
  onToggleMute,
  onUpdateRound,
  onScoreChange,
  onConsumeHint,
  onNextRound,
  scoreNotice,
}: GameArenaProps) {
  const currentRound = rounds[roundIndex];
  const entry: VocabEntry = currentRound.entry;

  const [chars, setChars] = useState<string[]>(() =>
    buildPrefilledChars(entry.word, currentRound.revealedIndices)
  );
  const [clueLoading, setClueLoading] = useState(false);
  const [clueError, setClueError] = useState<string | null>(null);
  const [artLoading, setArtLoading] = useState(false);
  const [artError, setArtError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'info'; message: string } | null>(
    null
  );
  const [shake, setShake] = useState(false);

  // Sync letter tiles whenever word or round changes
  useEffect(() => {
    setChars(buildPrefilledChars(entry.word, currentRound.revealedIndices));
    setFeedback(null);
    setClueError(null);
    setArtError(null);
    setClueLoading(false);
    setArtLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundIndex, entry.word]);

  // Keep revealed hint slots synced while preserving player's already-typed letters
  useEffect(() => {
    const revealedSet = new Set(currentRound.revealedIndices);
    setChars((prev) =>
      entry.word.split('').map((ch, idx) => {
        if (revealedSet.has(idx)) return ch.toUpperCase();
        return prev[idx] ?? (ch.match(/[a-zA-Z]/) ? '' : ch);
      })
    );
  }, [currentRound.revealedIndices, entry.word]);

  const fetchClues = useCallback(
    async (target: VocabEntry, idx: number, force = false) => {
      if (!force && rounds[idx]?.clue) return;
      setClueLoading(true);
      setClueError(null);
      try {
        const res = await fetch('/api/gemini/word-clues', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ word: target.word, thai: target.thai }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Could not load word definitions.');
        }
        onUpdateRound(idx, (prev) =>
          prev.entry.word === target.word ? { ...prev, clue: data as WordClue } : prev
        );
      } catch (err) {
        setClueError(err instanceof Error ? err.message : 'Unable to fetch definitions.');
      } finally {
        setClueLoading(false);
      }
    },
    [onUpdateRound, rounds]
  );

  const fetchIllustration = useCallback(
    async (target: VocabEntry, clue: WordClue | undefined, idx: number, force = false) => {
      if (!force && rounds[idx]?.illustration) return;
      setArtLoading(true);
      setArtError(null);
      try {
        const res = await fetch('/api/gemini/word-illustration', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            word: target.word,
            thai: target.thai,
            definitionEn: clue?.definitionEn ?? '',
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || 'Could not generate illustration.');
        }
        onUpdateRound(idx, (prev) =>
          prev.entry.word === target.word
            ? { ...prev, illustration: data as VectorIllustration }
            : prev
        );
      } catch (err) {
        setArtError(err instanceof Error ? err.message : 'Unable to generate illustration.');
      } finally {
        setArtLoading(false);
      }
    },
    [onUpdateRound, rounds]
  );

  useEffect(() => {
    if (!currentRound.clue && !clueLoading && !clueError) {
      void fetchClues(entry, roundIndex);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundIndex, entry.word, currentRound.clue]);

  useEffect(() => {
    if (currentRound.solved && !currentRound.illustration && !artLoading && !artError) {
      void fetchIllustration(entry, currentRound.clue, roundIndex);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentRound.solved, roundIndex, entry.word]);

  const handleSubmitGuess = () => {
    if (currentRound.solved) return;

    const guess = chars.join('');
    const hasBlank = entry.word
      .split('')
      .some((ch, i) => /[a-zA-Z]/.test(ch) && !chars[i]?.trim());

    if (hasBlank) {
      setFeedback({
        type: 'info',
        message: 'Fill in every blank letter tile before checking your answer.',
      });
      return;
    }

    if (isGuessCorrect(guess, entry.word)) {
      playCorrectSound(muted);
      setFeedback(null);
      onUpdateRound(roundIndex, (prev) => ({
        ...prev,
        solved: true,
        scoreDelta: prev.scoreDelta + CORRECT_POINTS,
      }));
      onScoreChange(CORRECT_POINTS, `+${CORRECT_POINTS}`);
      return;
    }

    playWrongSound(muted);
    setShake(false);
    requestAnimationFrame(() => setShake(true));
    setFeedback({
      type: 'error',
      message: `Not quite right (${WRONG_POINTS} points). Check the definitions and try again.`,
    });
    onUpdateRound(roundIndex, (prev) => ({
      ...prev,
      wrongAttempts: prev.wrongAttempts + 1,
      scoreDelta: prev.scoreDelta + WRONG_POINTS,
    }));
    onScoreChange(WRONG_POINTS, `${WRONG_POINTS}`);
  };

  const handleUnveilHint = () => {
    if (currentRound.solved || hintsLeft <= 0) return;
    const nextIdx = getNextHiddenIndex(entry.word, currentRound.revealedIndices);
    if (nextIdx === null) return;

    playHintChime(muted);
    onConsumeHint();
    onUpdateRound(roundIndex, (prev) => ({
      ...prev,
      revealedIndices: [...prev.revealedIndices, nextIdx],
      hintsUsed: prev.hintsUsed + 1,
      scoreDelta: prev.scoreDelta + HINT_POINTS,
    }));
    onScoreChange(HINT_POINTS, `${HINT_POINTS}`);
    setFeedback({
      type: 'info',
      message: `Revealed letter "${entry.word[nextIdx].toUpperCase()}" (${HINT_POINTS} point).`,
    });
  };

  const handleSkip = () => {
    if (currentRound.solved) return;
    onUpdateRound(roundIndex, (prev) => ({ ...prev, skipped: true }));
    onNextRound();
  };

  const nextHiddenIndex = getNextHiddenIndex(entry.word, currentRound.revealedIndices);
  const canUseHint = !currentRound.solved && hintsLeft > 0 && nextHiddenIndex !== null;
  const letterCount = countLetters(entry.word);
  const isFinalRound = roundIndex === SESSION_LENGTH - 1;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Clean unboxed HUD bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="font-mono font-semibold text-[#181A1B] tabular-nums">
            Round {roundIndex + 1} / {SESSION_LENGTH}
          </span>
          <span className="text-[#C7CCC3]" aria-hidden="true">
            |
          </span>
          <div className="relative flex items-center gap-1.5">
            <span className="text-[#5A6165]">Score:</span>
            <span className="font-mono font-semibold text-[#181A1B] tabular-nums">{score}</span>
            {scoreNotice && (
              <span
                key={scoreNotice.id}
                className={`animate-gwc-delta pointer-events-none ml-1 font-mono text-xs font-semibold tabular-nums ${
                  scoreNotice.amount > 0
                    ? 'text-[#14532D]'
                    : scoreNotice.amount === HINT_POINTS
                      ? 'text-[#B45309]'
                      : 'text-[#991B1B]'
                }`}
              >
                {scoreNotice.label}
              </span>
            )}
          </div>
          <span className="text-[#C7CCC3]" aria-hidden="true">
            |
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-[#5A6165]">Hints Left:</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                hintsLeft > 0 ? 'text-[#181A1B]' : 'text-[#991B1B]'
              }`}
            >
              {hintsLeft} / {MAX_HINTS}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
          title={muted ? 'Unmute sound effects' : 'Mute sound effects'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#DFE2DC] bg-white text-[#5A6165] transition-colors hover:border-[#C7CCC3] hover:text-[#181A1B]"
        >
          {muted ? (
            <VolumeX className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* 10-segment round progress bar */}
      <div
        className="mb-7 grid grid-cols-10 gap-1.5"
        role="progressbar"
        aria-valuenow={roundIndex + 1}
        aria-valuemin={1}
        aria-valuemax={SESSION_LENGTH}
        aria-label={`Round ${roundIndex + 1} of ${SESSION_LENGTH}`}
      >
        {rounds.map((r, i) => {
          let bg = 'bg-[#DFE2DC]';
          if (r.solved) bg = 'bg-[#14532D]';
          else if (r.skipped) bg = 'bg-[#B45309]/50';
          else if (i === roundIndex) bg = 'bg-[#181A1B]';
          return (
            <div key={i} className={`h-1.5 rounded-full transition-colors ${bg}`} />
          );
        })}
      </div>

      {/* Active Guess Card */}
      {!currentRound.solved ? (
        <section className="animate-gwc-fade-up rounded-lg border border-[#DFE2DC] bg-white p-6 sm:p-10">
          {/* Quiet single-line metadata header */}
          <div className="mb-8 flex flex-wrap items-center justify-center gap-2 text-xs text-[#5A6165]">
            <span>{currentRound.clue?.partOfSpeech ?? 'Vocabulary'}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{letterCount} letters</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {currentRound.revealedIndices.length} hint{' '}
              {currentRound.revealedIndices.length === 1 ? 'letter' : 'letters'} shown
            </span>
            {entry.note && (
              <>
                <span aria-hidden="true">·</span>
                <span>{entry.note}</span>
              </>
            )}
          </div>

          {/* Interactive Fill-in-the-Blank word tiles */}
          <div className="mb-9">
            <LetterTiles
              word={entry.word}
              revealedIndices={currentRound.revealedIndices}
              chars={chars}
              onChangeChars={(next) => {
                setChars(next);
                if (feedback?.type === 'info') setFeedback(null);
              }}
              onSubmit={handleSubmitGuess}
              onKeyTick={() => playKeyTick(muted)}
              shake={shake}
            />
          </div>

          <hr className="mb-8 border-[#DFE2DC]" />

          {/* Simultaneous English & Thai Definitions */}
          <div className="mx-auto mb-8 max-w-2xl space-y-5">
            {clueLoading && !currentRound.clue ? (
              <div className="space-y-4 py-2">
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[#5A6165]">
                    Definition (English)
                  </p>
                  <div className="h-5 w-4/5 animate-pulse rounded bg-[#ECEEE9]" />
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[#5A6165]">Definition (Thai)</p>
                  <div className="h-5 w-3/4 animate-pulse rounded bg-[#ECEEE9]" />
                </div>
              </div>
            ) : clueError && !currentRound.clue ? (
              <div className="flex flex-col items-start justify-between gap-3 rounded-md border border-[#991B1B]/25 bg-[#991B1B]/[0.04] p-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-2.5 text-sm text-[#991B1B]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{clueError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchClues(entry, roundIndex, true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#C7CCC3] bg-white px-3 py-1.5 text-xs font-medium text-[#181A1B] hover:bg-[#F5F6F4]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retry
                </button>
              </div>
            ) : (
              <>
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[#5A6165]">
                    Definition (English)
                  </p>
                  <p className="text-base leading-relaxed text-[#181A1B] sm:text-lg">
                    {currentRound.clue?.definitionEn}
                  </p>
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[#5A6165]">Definition (Thai)</p>
                  <p className="font-thai text-base leading-relaxed text-[#181A1B] sm:text-lg">
                    {currentRound.clue?.definitionTh}
                  </p>
                </div>

                {currentRound.clue?.exampleBlank && (
                  <div className="pt-2">
                    <p className="mb-1 text-xs font-medium text-[#5A6165]">Context sentence</p>
                    <p className="text-sm italic leading-relaxed text-[#5A6165]">
                      “{currentRound.clue.exampleBlank}”
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Feedback line */}
          {feedback && (
            <div
              role="alert"
              className={`mx-auto mb-6 flex max-w-2xl items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium ${
                feedback.type === 'error'
                  ? 'border border-[#991B1B]/25 bg-[#991B1B]/[0.05] text-[#991B1B]'
                  : 'border border-[#B45309]/25 bg-[#B45309]/[0.05] text-[#B45309]'
              }`}
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Primary Action Bar */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleSubmitGuess}
              className="min-h-[44px] rounded-md bg-[#14532D] px-7 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#0F3F22]"
            >
              Check Answer
            </button>

            <button
              type="button"
              onClick={handleUnveilHint}
              disabled={!canUseHint}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[#C7CCC3] bg-white px-5 py-2.5 text-sm font-medium text-[#181A1B] whitespace-nowrap shrink-0 transition-colors hover:border-[#B45309] hover:text-[#B45309] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
              <span>Unveil a Letter</span>
              <span className="font-mono text-xs text-[#5A6165] tabular-nums">
                ({hintsLeft} left · {HINT_POINTS} pt)
              </span>
            </button>

            <button
              type="button"
              onClick={handleSkip}
              className="min-h-[44px] px-4 py-2.5 text-sm font-medium text-[#5A6165] whitespace-nowrap shrink-0 transition-colors hover:text-[#181A1B]"
            >
              Skip
            </button>
          </div>
        </section>
      ) : (
        /* Post-Answer Reveal (ONLY rendered after answering correctly!) */
        <section className="animate-gwc-fade-up rounded-lg border border-[#DFE2DC] bg-white p-6 sm:p-10">
          <div className="grid items-stretch gap-8 lg:grid-cols-2 lg:gap-10">
            <div className="flex flex-col justify-between gap-6">
              <div>
                <div className="mb-4 flex items-center gap-2 text-sm font-medium text-[#14532D]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Correct · +{CORRECT_POINTS} points</span>
                </div>

                <div className="mb-2 flex flex-wrap items-baseline gap-3">
                  <h2 className="font-display text-4xl font-semibold tracking-tight text-[#181A1B] sm:text-5xl">
                    {entry.word}
                  </h2>
                  <button
                    type="button"
                    onClick={() => speakWord(entry.word)}
                    aria-label={`Pronounce ${entry.word}`}
                    title={`Pronounce ${entry.word}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#DFE2DC] text-[#5A6165] transition-colors hover:border-[#14532D] hover:text-[#14532D]"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mb-6 flex flex-wrap items-center gap-2 text-sm text-[#5A6165]">
                  {currentRound.clue?.partOfSpeech && (
                    <span>{currentRound.clue.partOfSpeech}</span>
                  )}
                  {currentRound.clue?.phonetic && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-xs">{currentRound.clue.phonetic}</span>
                    </>
                  )}
                </div>

                <hr className="mb-6 border-[#DFE2DC]" />

                <div className="space-y-4">
                  <div>
                    <p className="mb-1 text-xs font-semibold text-[#5A6165]">
                      Official Thai Translation
                    </p>
                    <p className="font-thai text-2xl font-semibold text-[#181A1B]">
                      {entry.thai}
                    </p>
                  </div>

                  {currentRound.clue?.definitionEn && (
                    <div>
                      <p className="mb-1 text-xs font-semibold text-[#5A6165]">Definition</p>
                      <p className="text-sm leading-relaxed text-[#181A1B]">
                        {currentRound.clue.definitionEn}
                      </p>
                      <p className="font-thai mt-1 text-sm leading-relaxed text-[#5A6165]">
                        {currentRound.clue.definitionTh}
                      </p>
                    </div>
                  )}

                  {currentRound.clue?.exampleFull && (
                    <div>
                      <p className="mb-1 text-xs font-semibold text-[#5A6165]">Example</p>
                      <p className="text-sm italic leading-relaxed text-[#5A6165]">
                        “{currentRound.clue.exampleFull}”
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2">
                <div className="mb-4 flex items-center gap-3 text-xs text-[#5A6165] tabular-nums">
                  <span>Wrong attempts: {currentRound.wrongAttempts}</span>
                  <span aria-hidden="true">·</span>
                  <span>Hints used: {currentRound.hintsUsed}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Round net: {currentRound.scoreDelta >= 0 ? '+' : ''}
                    {currentRound.scoreDelta}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onNextRound}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-[#14532D] px-6 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#0F3F22]"
                >
                  <span>{isFinalRound ? 'View Final Results' : 'Next Word'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex flex-col">
              <p className="mb-2 text-xs font-semibold text-[#5A6165]">Generated Illustration</p>
              <div className="flex-1">
                <VectorArtwork
                  illustration={currentRound.illustration ?? null}
                  loading={artLoading}
                  error={artError}
                  onRetry={() => void fetchIllustration(entry, currentRound.clue, roundIndex, true)}
                />
              </div>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
