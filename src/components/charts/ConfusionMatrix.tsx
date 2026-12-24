import { useState } from 'react';
import { formatEmotionLabel } from '../../constants/emotions';

interface ConfusionMatrixProps {
  labels: string[];
  matrix: number[][];
  totalRecords?: number;
  correctRecords?: number;
  incorrectRecords?: number;
  accuracy?: number;
}

/**
 * Chart 5 — Interactive 6x6 confusion matrix heatmap for verified held-out test predictions.
 * Highlights correct diagonal vs incorrect off-diagonal cells with responsive scroll container.
 */
export function ConfusionMatrix({
  labels,
  matrix,
  totalRecords,
  correctRecords,
  incorrectRecords,
  accuracy,
}: ConfusionMatrixProps) {
  const [hovered, setHovered] = useState<{
    row: number;
    col: number;
    value: number;
    rowTotal: number;
    isCorrect: boolean;
  } | null>(null);

  const rowTotals = matrix.map((row) => row.reduce((acc, v) => acc + v, 0));
  const computedTotal = totalRecords ?? rowTotals.reduce((acc, v) => acc + v, 0);
  const computedCorrect =
    correctRecords ?? matrix.reduce((acc, row, i) => acc + (row[i] ?? 0), 0);
  const computedIncorrect = incorrectRecords ?? Math.max(0, computedTotal - computedCorrect);
  const computedAcc =
    accuracy !== undefined
      ? accuracy
      : computedTotal > 0
        ? computedCorrect / computedTotal
        : 0;
  const maxVal = Math.max(1, ...matrix.flat());

  return (
    <div className="space-y-5">
      {/* Compact evaluation summary strip */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-white/[0.08] pb-3 font-mono text-xs tabular-nums">
        <span className="text-[#A6A6B0]">
          Total Records: <strong className="text-white">{computedTotal.toLocaleString()}</strong>
        </span>
        <span className="text-[#A6A6B0]">
          Correct:{' '}
          <strong className="text-[#89F336]">{computedCorrect.toLocaleString()}</strong>
        </span>
        <span className="text-[#A6A6B0]">
          Incorrect:{' '}
          <strong className="text-[#E86F51]">{computedIncorrect.toLocaleString()}</strong>
        </span>
        <span className="text-[#A6A6B0]">
          Accuracy:{' '}
          <strong className="text-white">{(computedAcc * (computedAcc <= 1 ? 100 : 1)).toFixed(2)}%</strong>
        </span>
      </div>

      {/* Scrollable Heatmap Grid */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[580px]">
          <div
            className="mb-2 grid gap-1.5"
            style={{ gridTemplateColumns: `116px repeat(${labels.length}, minmax(0, 1fr))` }}
          >
            <div className="flex items-end pb-1 font-mono text-[10px] uppercase tracking-wider text-[#6E6E78]">
              Actual \ Pred
            </div>
            {labels.map((label) => (
              <div
                key={`col-${label}`}
                className="truncate text-center font-mono text-[11px] uppercase tracking-wider text-[#A6A6B0]"
              >
                {formatEmotionLabel(label)}
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            {matrix.map((row, rIdx) => {
              const total = rowTotals[rIdx] || 1;
              return (
                <div
                  key={`row-${labels[rIdx]}`}
                  className="grid gap-1.5"
                  style={{
                    gridTemplateColumns: `116px repeat(${labels.length}, minmax(0, 1fr))`,
                  }}
                >
                  <div className="flex items-center pr-2 font-mono text-[11px] uppercase tracking-wider text-[#A6A6B0]">
                    {formatEmotionLabel(labels[rIdx])}
                  </div>
                  {row.map((val, cIdx) => {
                    const intensity = val / maxVal;
                    const isDiag = rIdx === cIdx;
                    const isHovered = hovered?.row === rIdx && hovered?.col === cIdx;
                    const bg = isDiag
                      ? `rgba(137, 243, 54, ${0.14 + intensity * 0.72})`
                      : val > 0
                        ? `rgba(232, 111, 81, ${0.08 + intensity * 0.48})`
                        : 'rgba(255, 255, 255, 0.02)';
                    const textColor = isDiag && intensity > 0.5 ? '#0B0B0C' : '#FFFFFF';

                    return (
                      <button
                        key={`${rIdx}-${cIdx}`}
                        type="button"
                        onMouseEnter={() =>
                          setHovered({
                            row: rIdx,
                            col: cIdx,
                            value: val,
                            rowTotal: total,
                            isCorrect: isDiag,
                          })
                        }
                        onMouseLeave={() => setHovered(null)}
                        onFocus={() =>
                          setHovered({
                            row: rIdx,
                            col: cIdx,
                            value: val,
                            rowTotal: total,
                            isCorrect: isDiag,
                          })
                        }
                        onBlur={() => setHovered(null)}
                        style={{ backgroundColor: bg, color: textColor }}
                        className={`flex h-12 flex-col items-center justify-center rounded-md border font-mono text-xs tabular-nums transition-transform duration-150 ${
                          isHovered
                            ? 'z-10 scale-[1.03] border-[#FFFFFF]'
                            : isDiag
                              ? 'border-[#89F336]/30'
                              : 'border-white/[0.06]'
                        }`}
                      >
                        <span className="font-semibold">{val.toLocaleString()}</span>
                        <span className="text-[10px] opacity-80">
                          {((val / total) * 100).toFixed(0)}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Legend + Live Hover Details */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3 font-mono text-xs text-[#A6A6B0]">
        <div className="min-h-[20px]">
          {hovered ? (
            <span>
              Actual <strong className="text-white">{formatEmotionLabel(labels[hovered.row])}</strong>{' '}
              → Predicted{' '}
              <strong className={hovered.isCorrect ? 'text-[#89F336]' : 'text-[#E86F51]'}>
                {formatEmotionLabel(labels[hovered.col])}
              </strong>
              : <span className="tabular-nums text-white">{hovered.value.toLocaleString()}</span> (
              {((hovered.value / hovered.rowTotal) * 100).toFixed(1)}% of actual class ·{' '}
              {hovered.isCorrect ? 'Correct' : 'Misclassified'})
            </span>
          ) : (
            <span>Hover or focus any cell to inspect exact classification frequency.</span>
          )}
        </div>

        <div className="flex items-center gap-4 text-[10px] uppercase tracking-wider text-[#7E7E88]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#89F336]/75" />
            Correct
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#E86F51]/55" />
            Misclassified
          </span>
        </div>
      </div>
    </div>
  );
}
