export interface VocabEntry {
  word: string;
  thai: string;
  note?: string;
}

export interface WordClue {
  word: string;
  partOfSpeech: string;
  phonetic: string;
  definitionEn: string;
  definitionTh: string;
  exampleBlank: string;
  exampleFull: string;
}

export type VectorShapeType = 'circle' | 'ellipse' | 'rect' | 'line' | 'polygon' | 'polyline';

export interface VectorShape {
  type: VectorShapeType;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  rotate?: number;
  cx?: number;
  cy?: number;
  r?: number;
  rx?: number;
  ry?: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  points?: string;
  strokeLinecap?: 'round' | 'butt' | 'square';
  strokeLinejoin?: 'round' | 'miter' | 'bevel';
}

export interface VectorIllustration {
  word: string;
  background: string;
  palette: string[];
  caption: string;
  shapes: VectorShape[];
}

export interface RoundRecord {
  roundNumber: number;
  entry: VocabEntry;
  clue?: WordClue;
  illustration?: VectorIllustration;
  revealedIndices: number[];
  wrongAttempts: number;
  hintsUsed: number;
  scoreDelta: number;
  solved: boolean;
  skipped: boolean;
}

export interface SessionSummary {
  id: string;
  completedAt: string;
  finalScore: number;
  totalRounds: number;
  solvedCount: number;
  wrongAttemptsTotal: number;
  hintsUsedTotal: number;
  rounds: Array<{
    word: string;
    thai: string;
    solved: boolean;
    wrongAttempts: number;
    hintsUsed: number;
    scoreDelta: number;
  }>;
}

export type AppView = 'play' | 'rules' | 'bank' | 'history' | 'summary';

export interface ScoreDeltaNotice {
  id: number;
  amount: number;
  label: string;
}
