import { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp, Cpu, HelpCircle } from 'lucide-react';
import { emotiscopeApi } from '../services/api';
import type { ExplanationResponse } from '../types/emotiscope';

interface ExplainablePredictionCardProps {
  text: string;
}

export function ExplainablePredictionCard({ text }: ExplainablePredictionCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [explanation, setExplanation] = useState<ExplanationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = text.trim();
    if (!trimmed) {
      setExplanation(null);
      setLoading(false);
      setError(null);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    setExplanation(null);

    emotiscopeApi
      .getExplanation(trimmed)
      .then((res) => {
        if (active) setExplanation(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load explanation.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [text]);

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-white/[0.02]"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#89F336]/30 bg-[#89F336]/10 text-[#89F336]">
            <Cpu className="h-3.5 w-3.5" />
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold text-white">
              Explainable Prediction Insights (TF-IDF × Linear SVM)
            </h4>
            <p className="text-[11px] text-[#8E8E98]">
              Inspect which n-gram features drove this specific classification decision
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-[#89F336]">
          <span>{expanded ? 'Hide Details' : 'View Breakdown'}</span>
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-white/[0.08] p-5 space-y-4">
          {loading && !explanation ? (
            <div className="py-8 text-center font-mono text-xs text-[#89F336] animate-pulse">
              Computing feature contributions from Linear SVM hyperplane...
            </div>
          ) : error ? (
            <div className="rounded-lg border border-[#E86F51]/40 bg-[#E86F51]/10 px-3.5 py-2.5 text-xs text-[#F4B5A4]">
              {error}
            </div>
          ) : explanation ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2 text-xs text-[#A6A6B0]">
                <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#89F336]" />
                <span>{explanation.note}</span>
              </div>

              {explanation.contributions.length === 0 ? (
                <div className="rounded-lg border border-white/[0.06] bg-[#0B0B0C] px-4 py-3 text-xs text-[#8E8E98]">
                  No multi-character n-gram tokens matched the TF-IDF vocabulary for this input.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-white/[0.06]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="bg-[#0B0B0C]">
                      <tr>
                        <th className="px-3.5 py-2.5 font-mono text-[11px] font-medium text-[#7E7E88]">
                          Feature / N-gram
                        </th>
                        <th className="px-3.5 py-2.5 font-mono text-[11px] font-medium text-[#7E7E88] text-right">
                          TF-IDF Value
                        </th>
                        <th className="px-3.5 py-2.5 font-mono text-[11px] font-medium text-[#7E7E88] text-right">
                          SVM Coefficient
                        </th>
                        <th className="px-3.5 py-2.5 font-mono text-[11px] font-medium text-[#7E7E88] text-right">
                          Contribution
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {explanation.contributions.map((c, i) => (
                        <tr key={`${c.feature}-${i}`} className="hover:bg-white/[0.02]">
                          <td className="px-3.5 py-2 font-mono text-white font-medium">
                            "{c.feature}"
                          </td>
                          <td className="px-3.5 py-2 font-mono text-[#A6A6B0] text-right tabular-nums">
                            {c.tfidf.toFixed(4)}
                          </td>
                          <td className="px-3.5 py-2 font-mono text-[#A6A6B0] text-right tabular-nums">
                            {c.coefficient.toFixed(4)}
                          </td>
                          <td
                            className={`px-3.5 py-2 font-mono font-medium text-right tabular-nums ${
                              c.contribution >= 0 ? 'text-[#89F336]' : 'text-[#E86F51]'
                            }`}
                          >
                            {c.contribution >= 0 ? '+' : ''}
                            {c.contribution.toFixed(4)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
