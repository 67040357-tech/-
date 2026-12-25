import { VocabEntry } from '../types';

export const STARTING_SCORE = 100;
export const CORRECT_POINTS = 10;
export const WRONG_POINTS = -2;
export const HINT_POINTS = -1;
export const MAX_HINTS = 3;
export const SESSION_LENGTH = 10;

export function isLetterChar(ch: string): boolean {
  return /^[a-zA-Z]$/.test(ch);
}

/**
 * Returns the initial revealed character indices for a word following GWC rules:
 * - Short word (<= 5 letters): reveal 2 letters (first & last; 1 letter if length <= 2 so it stays playable)
 * - Long word (> 5 letters): reveal 3 letters (first, second, & last)
 * Non-letter characters (e.g., hyphen in X-ray) are always visible and excluded from counts.
 */
export function getInitialRevealedIndices(word: string): number[] {
  const letterIndices: number[] = [];
  for (let i = 0; i < word.length; i++) {
    if (isLetterChar(word[i])) {
      letterIndices.push(i);
    }
  }

  const len = letterIndices.length;
  if (len <= 2) {
    return letterIndices.slice(0, 1);
  }
  if (len <= 5) {
    return [letterIndices[0], letterIndices[len - 1]];
  }
  return [letterIndices[0], letterIndices[1], letterIndices[len - 1]];
}

/**
 * Returns the next hidden alphabetic letter index from left to right, or null if none remain.
 */
export function getNextHiddenIndex(word: string, revealedIndices: number[]): number | null {
  const revealedSet = new Set(revealedIndices);
  for (let i = 0; i < word.length; i++) {
    if (isLetterChar(word[i]) && !revealedSet.has(i)) {
      return i;
    }
  }
  return null;
}

export function formatMaskedWord(word: string, revealedIndices: number[]): string {
  const revealedSet = new Set(revealedIndices);
  return word
    .split('')
    .map((ch, idx) => {
      if (!isLetterChar(ch)) return ch;
      return revealedSet.has(idx) ? ch.toUpperCase() : '_';
    })
    .join(' ');
}

export function pickRandomSession(list: VocabEntry[], count: number = SESSION_LENGTH): VocabEntry[] {
  const pool = [...list];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export function normalizeWord(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '');
}

export function isGuessCorrect(guess: string, targetWord: string): boolean {
  return normalizeWord(guess) === normalizeWord(targetWord);
}

export function countLetters(word: string): number {
  let count = 0;
  for (let i = 0; i < word.length; i++) {
    if (isLetterChar(word[i])) count++;
  }
  return count;
}

export function buildPrefilledChars(word: string, revealedIndices: number[]): string[] {
  const revealedSet = new Set(revealedIndices);
  return word.split('').map((ch, i) => {
    if (!isLetterChar(ch)) return ch;
    return revealedSet.has(i) ? ch.toUpperCase() : '';
  });
}
