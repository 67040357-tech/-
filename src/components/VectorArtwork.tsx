import { RefreshCw, ImageOff } from 'lucide-react';
import { VectorIllustration, VectorShape } from '../types';

interface VectorArtworkProps {
  illustration: VectorIllustration | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

function getTransform(shape: VectorShape): string | undefined {
  if (!shape.rotate) return undefined;
  let cx = 200;
  let cy = 150;
  if (shape.cx !== undefined && shape.cy !== undefined) {
    cx = shape.cx;
    cy = shape.cy;
  } else if (
    shape.x !== undefined &&
    shape.y !== undefined &&
    shape.width !== undefined &&
    shape.height !== undefined
  ) {
    cx = shape.x + shape.width / 2;
    cy = shape.y + shape.height / 2;
  }
  return `rotate(${shape.rotate} ${cx} ${cy})`;
}

function renderShape(shape: VectorShape, idx: number) {
  const common = {
    fill: shape.fill ?? 'none',
    stroke: shape.stroke && shape.stroke !== 'none' ? shape.stroke : undefined,
    strokeWidth: shape.strokeWidth,
    opacity: shape.opacity ?? 1,
    transform: getTransform(shape),
    strokeLinecap: shape.strokeLinecap,
    strokeLinejoin: shape.strokeLinejoin,
  };

  switch (shape.type) {
    case 'circle':
      return <circle key={idx} cx={shape.cx} cy={shape.cy} r={shape.r} {...common} />;
    case 'ellipse':
      return (
        <ellipse
          key={idx}
          cx={shape.cx}
          cy={shape.cy}
          rx={shape.rx}
          ry={shape.ry}
          {...common}
        />
      );
    case 'rect':
      return (
        <rect
          key={idx}
          x={shape.x}
          y={shape.y}
          width={shape.width}
          height={shape.height}
          rx={shape.rx}
          {...common}
        />
      );
    case 'line':
      return (
        <line
          key={idx}
          x1={shape.x1}
          y1={shape.y1}
          x2={shape.x2}
          y2={shape.y2}
          {...common}
          fill="none"
        />
      );
    case 'polygon':
      return <polygon key={idx} points={shape.points} {...common} />;
    case 'polyline':
      return <polyline key={idx} points={shape.points} {...common} fill="none" />;
    default:
      return null;
  }
}

export function VectorArtwork({ illustration, loading, error, onRetry }: VectorArtworkProps) {
  if (loading) {
    return (
      <div className="flex h-full min-h-[260px] flex-col justify-between rounded-lg border border-[#DFE2DC] bg-[#ECEEE9] p-5">
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#C7CCC3] border-t-[#14532D]" />
          <p className="text-xs font-medium text-[#5A6165]">Composing word illustration...</p>
        </div>
        <div className="h-3 w-2/5 rounded bg-[#DFE2DC]" />
      </div>
    );
  }

  if (error || !illustration) {
    return (
      <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 rounded-lg border border-[#DFE2DC] bg-[#ECEEE9] p-6 text-center">
        <ImageOff className="h-6 w-6 text-[#5A6165]" aria-hidden="true" />
        <p className="max-w-xs text-xs leading-relaxed text-[#5A6165]">
          {error ?? 'Could not generate illustration for this word.'}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#C7CCC3] bg-white px-3 py-1.5 text-xs font-medium text-[#181A1B] transition-colors hover:bg-[#F5F6F4]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry Illustration
        </button>
      </div>
    );
  }

  return (
    <figure className="animate-gwc-fade-up flex h-full flex-col overflow-hidden rounded-lg border border-[#DFE2DC] bg-white">
      <div
        className="relative flex aspect-[4/3] w-full flex-1 items-center justify-center overflow-hidden"
        style={{ backgroundColor: illustration.background }}
      >
        <svg
          viewBox="0 0 400 300"
          role="img"
          aria-label={`Editorial illustration for ${illustration.word}: ${illustration.caption}`}
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <filter id="gwc-paper-grain">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.9"
                numOctaves="2"
                stitchTiles="stitch"
              />
              <feColorMatrix type="saturate" values="0" />
              <feComponentTransfer>
                <feFuncA type="linear" slope="0.035" />
              </feComponentTransfer>
              <feBlend in="SourceGraphic" mode="multiply" />
            </filter>
          </defs>
          <rect x="0" y="0" width="400" height="300" fill={illustration.background} />
          <g>{illustration.shapes.map((shape, idx) => renderShape(shape, idx))}</g>
          <rect
            x="0"
            y="0"
            width="400"
            height="300"
            fill="#FFFFFF"
            opacity="0.01"
            filter="url(#gwc-paper-grain)"
            pointerEvents="none"
          />
        </svg>
      </div>

      <figcaption className="flex items-center justify-between gap-3 border-t border-[#DFE2DC] bg-[#FAFBF9] px-4 py-2.5">
        <span className="truncate text-xs text-[#5A6165]">{illustration.caption}</span>
        <button
          type="button"
          onClick={onRetry}
          title="Regenerate illustration"
          aria-label="Regenerate illustration"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[#5A6165] transition-colors hover:text-[#14532D]"
        >
          <RefreshCw className="h-3 w-3" aria-hidden="true" />
          Redraw
        </button>
      </figcaption>
    </figure>
  );
}
