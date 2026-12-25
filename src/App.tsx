import { useCallback, useEffect, useRef, useState } from 'react';
import { VOCABULARY_LIST } from './data/vocabulary';
import {
  getInitialRevealedIndices,
  MAX_HINTS,
  pickRandomSession,
  SESSION_LENGTH,
  STARTING_SCORE,
} from './lib/wordUtils';
import { clearHistory, loadHistory, loadMuted, saveMuted, saveSessionToHistory } from './lib/storage';
import { playSessionComplete } from './lib/sound';
import { AppView, RoundRecord, ScoreDeltaNotice, SessionSummary as SessionSummaryType } from './types';
import { TopBar } from './components/TopBar';
import { GameArena } from './components/GameArena';
import { SessionSummary } from './components/SessionSummary';
import { HowToPlayView } from './components/HowToPlayView';
import { WordBankView } from './components/WordBankView';
import { HistoryView } from './components/HistoryView';

function createInitialRounds(): RoundRecord[] {
  const picked = pickRandomSession(VOCABULARY_LIST, SESSION_LENGTH);
  return picked.map((entry, idx) => ({
    roundNumber: idx + 1,
    entry,
    revealedIndices: getInitialRevealedIndices(entry.word),
    wrongAttempts: 0,
    hintsUsed: 0,
    scoreDelta: 0,
    solved: false,
    skipped: false,
  }));
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('play');
  const [rounds, setRounds] = useState<RoundRecord[]>(() => createInitialRounds());
  const [roundIndex, setRoundIndex] = useState(0);
  const [score, setScore] = useState(STARTING_SCORE);
  const [hintsLeft, setHintsLeft] = useState(MAX_HINTS);
  const [muted, setMuted] = useState<boolean>(() => loadMuted());
  const [history, setHistory] = useState<SessionSummaryType[]>(() => loadHistory());
  const [completedSummary, setCompletedSummary] = useState<SessionSummaryType | null>(null);
  const [scoreNotice, setScoreNotice] = useState<ScoreDeltaNotice | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const noticeCounterRef = useRef(0);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      saveMuted(next);
      return next;
    });
  }, []);

  const handleScoreChange = useCallback((delta: number, label: string) => {
    setScore((prev) => prev + delta);
    noticeCounterRef.current += 1;
    setScoreNotice({ id: noticeCounterRef.current, amount: delta, label });
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setScoreNotice(null);
    }, 950);
  }, []);

  const handleUpdateRound = useCallback(
    (index: number, updater: (prev: RoundRecord) => RoundRecord) => {
      setRounds((prev) => {
        const next = [...prev];
        if (!next[index]) return prev;
        next[index] = updater(next[index]);
        return next;
      });
    },
    []
  );

  const handleConsumeHint = useCallback(() => {
    setHintsLeft((prev) => Math.max(0, prev - 1));
  }, []);

  const handleNewSession = useCallback(() => {
    setRounds(createInitialRounds());
    setRoundIndex(0);
    setScore(STARTING_SCORE);
    setHintsLeft(MAX_HINTS);
    setCompletedSummary(null);
    setScoreNotice(null);
    setActiveView('play');
  }, []);

  const handleNextRound = useCallback(() => {
    if (roundIndex < SESSION_LENGTH - 1) {
      setRoundIndex((prev) => prev + 1);
      return;
    }

    const summary: SessionSummaryType = {
      id: `${Date.now()}`,
      completedAt: new Date().toISOString(),
      finalScore: score,
      totalRounds: rounds.length,
      solvedCount: rounds.filter((r) => r.solved).length,
      wrongAttemptsTotal: rounds.reduce((acc, r) => acc + r.wrongAttempts, 0),
      hintsUsedTotal: rounds.reduce((acc, r) => acc + r.hintsUsed, 0),
      rounds: rounds.map((r) => ({
        word: r.entry.word,
        thai: r.entry.thai,
        solved: r.solved,
        wrongAttempts: r.wrongAttempts,
        hintsUsed: r.hintsUsed,
        scoreDelta: r.scoreDelta,
      })),
    };

    const nextHistory = saveSessionToHistory(summary);
    setHistory(nextHistory);
    setCompletedSummary(summary);
    setActiveView('summary');
    playSessionComplete(muted);
  }, [roundIndex, rounds, score, muted]);

  const handleClearHistory = useCallback(() => {
    clearHistory();
    setHistory([]);
  }, []);

  const bestScore =
    history.length > 0 ? Math.max(...history.map((s) => s.finalScore)) : score;

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F6F4] text-[#181A1B]">
      <TopBar
        activeView={activeView}
        onNavigate={setActiveView}
        onNewSession={handleNewSession}
      />

      <div className="flex-1">
        {activeView === 'play' && (
          <GameArena
            roundIndex={roundIndex}
            rounds={rounds}
            score={score}
            hintsLeft={hintsLeft}
            muted={muted}
            onToggleMute={handleToggleMute}
            onUpdateRound={handleUpdateRound}
            onScoreChange={handleScoreChange}
            onConsumeHint={handleConsumeHint}
            onNextRound={handleNextRound}
            scoreNotice={scoreNotice}
          />
        )}

        {activeView === 'summary' && completedSummary && (
          <SessionSummary
            summary={completedSummary}
            bestScore={bestScore}
            onPlayAgain={handleNewSession}
            onViewHistory={() => setActiveView('history')}
          />
        )}

        {activeView === 'rules' && (
          <HowToPlayView
            totalWords={VOCABULARY_LIST.length}
            onStartPlaying={() => setActiveView(completedSummary ? 'summary' : 'play')}
          />
        )}

        {activeView === 'bank' && <WordBankView words={VOCABULARY_LIST} />}

        {activeView === 'history' && (
          <HistoryView
            history={history}
            onClearHistory={handleClearHistory}
            onStartPlaying={() => setActiveView(completedSummary ? 'summary' : 'play')}
          />
        )}
      </div>

      <footer className="border-t border-[#DFE2DC] bg-[#F5F6F4] py-5">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-[#5A6165] sm:px-6 lg:px-8">
          <span>The Gemini Word Challenge (GWC)</span>
          <span className="tabular-nums">{VOCABULARY_LIST.length} vocabulary entries · 10 words per session</span>
        </div>
      </footer>
    </div>
  );
}
