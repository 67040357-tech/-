import { useEffect, useRef } from 'react';
import { isLetterChar } from '../lib/wordUtils';

interface LetterTilesProps {
  word: string;
  revealedIndices: number[];
  chars: string[];
  onChangeChars: (next: string[]) => void;
  onSubmit: () => void;
  onKeyTick: () => void;
  disabled?: boolean;
  shake?: boolean;
}

export function LetterTiles({
  word,
  revealedIndices,
  chars,
  onChangeChars,
  onSubmit,
  onKeyTick,
  disabled = false,
  shake = false,
}: LetterTilesProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const revealedSet = new Set(revealedIndices);

  const editableIndices: number[] = [];
  for (let i = 0; i < word.length; i++) {
    if (isLetterChar(word[i]) && !revealedSet.has(i)) {
      editableIndices.push(i);
    }
  }

  useEffect(() => {
    if (disabled) return;
    const firstEmpty = editableIndices.find((idx) => !chars[idx]);
    if (firstEmpty !== undefined) {
      inputRefs.current[firstEmpty]?.focus();
    }
    // Focus only when round/word resets
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [word, disabled]);

  // Refocus next empty when a hint unveils the currently focused slot
  useEffect(() => {
    if (disabled) return;
    const active = document.activeElement;
    const isTileFocused = inputRefs.current.some((el) => el && el === active);
    if (!isTileFocused) return;
    const firstEmpty = editableIndices.find((idx) => !chars[idx]);
    if (firstEmpty !== undefined) {
      inputRefs.current[firstEmpty]?.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealedIndices.length]);

  const handleChange = (index: number, raw: string) => {
    if (disabled) return;
    const letters = raw.replace(/[^a-zA-Z]/g, '').toUpperCase();
    const next = [...chars];

    if (letters.length === 0) {
      next[index] = '';
      onChangeChars(next);
      return;
    }

    onKeyTick();

    if (letters.length === 1) {
      next[index] = letters[0];
      onChangeChars(next);
      const posInEditable = editableIndices.indexOf(index);
      if (posInEditable >= 0 && posInEditable < editableIndices.length - 1) {
        inputRefs.current[editableIndices[posInEditable + 1]]?.focus();
      }
      return;
    }

    // Handle paste of multiple letters across remaining editable tiles
    const startPos = editableIndices.indexOf(index);
    if (startPos >= 0) {
      for (let k = 0; k < letters.length && startPos + k < editableIndices.length; k++) {
        next[editableIndices[startPos + k]] = letters[k];
      }
      onChangeChars(next);
      const focusPos = Math.min(startPos + letters.length, editableIndices.length - 1);
      inputRefs.current[editableIndices[focusPos]]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSubmit();
      return;
    }

    const pos = editableIndices.indexOf(index);
    if (e.key === 'Backspace') {
      if (!chars[index] && pos > 0) {
        e.preventDefault();
        const prevIdx = editableIndices[pos - 1];
        const next = [...chars];
        next[prevIdx] = '';
        onChangeChars(next);
        inputRefs.current[prevIdx]?.focus();
      }
      return;
    }

    if (e.key === 'ArrowLeft' && pos > 0) {
      e.preventDefault();
      inputRefs.current[editableIndices[pos - 1]]?.focus();
      return;
    }

    if (e.key === 'ArrowRight' && pos < editableIndices.length - 1) {
      e.preventDefault();
      inputRefs.current[editableIndices[pos + 1]]?.focus();
    }
  };

  const isLong = word.length >= 10;
  const tileSizeClass = isLong
    ? 'h-12 w-9 text-lg sm:h-14 sm:w-11 sm:text-xl'
    : 'h-13 w-11 text-xl sm:h-15 sm:w-13 sm:text-2xl';

  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 ${
        shake ? 'animate-gwc-shake' : ''
      }`}
      role="group"
      aria-label="Fill in the blank word tiles"
    >
      {word.split('').map((ch, idx) => {
        if (!isLetterChar(ch)) {
          return (
            <span
              key={idx}
              className="flex h-12 w-5 items-center justify-center font-mono text-2xl font-medium text-[#5A6165]"
              aria-hidden="true"
            >
              {ch}
            </span>
          );
        }

        const isRevealed = revealedSet.has(idx);
        if (isRevealed) {
          return (
            <div
              key={idx}
              className={`${tileSizeClass} flex items-center justify-center rounded-md border border-[#DFE2DC] border-b-2 border-b-[#14532D] bg-[#ECEEE9] font-mono font-semibold uppercase text-[#181A1B] select-none transition-colors`}
              aria-label={`Revealed letter ${ch.toUpperCase()}`}
            >
              {ch.toUpperCase()}
            </div>
          );
        }

        return (
          <input
            key={idx}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={word.length}
            disabled={disabled}
            value={chars[idx] ?? ''}
            onChange={(e) => handleChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onFocus={(e) => e.currentTarget.select()}
            aria-label={`Letter ${idx + 1} of ${word.length}`}
            className={`${tileSizeClass} rounded-md border border-[#C7CCC3] bg-white text-center font-mono font-semibold uppercase text-[#181A1B] transition-colors placeholder:text-[#B5BBB1] hover:border-[#14532D]/60 focus:border-[#14532D] focus:bg-[#14532D]/[0.03] focus:outline-none disabled:bg-[#F5F6F4] disabled:text-[#5A6165]`}
            placeholder="_"
          />
        );
      })}
    </div>
  );
}
