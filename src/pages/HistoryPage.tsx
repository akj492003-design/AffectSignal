import { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { BlueprintCard } from '../components/motion/BlueprintCard';
import {
  EMOTION_ORDER,
  formatDateTime,
  formatEmotionLabel,
  getEmotionMeta,
} from '../constants/emotions';
import { emotiscopeApi } from '../services/api';
import type { HistoryResponse } from '../types/emotiscope';

interface HistoryPageProps {
  history: HistoryResponse | null;
  onCleared: () => void;
}

export function HistoryPage({ history, onCleared }: HistoryPageProps) {
  const [emotionFilter, setEmotionFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'single' | 'bulk'>('all');
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredEvents = useMemo(() => {
    const events = history?.events ?? [];
    return events.filter((ev) => {
      const matchEmotion = emotionFilter === 'all' || ev.emotion === emotionFilter;
      const matchType = typeFilter === 'all' || ev.input_type === typeFilter;
      return matchEmotion && matchType;
    });
  }, [history, emotionFilter, typeFilter]);

  const handleClear = async () => {
    setClearing(true);
    setError(null);
    try {
      await emotiscopeApi.clearHistory();
      setConfirmClear(false);
      onCleared();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to clear session history.');
    } finally {
      setClearing(false);
    }
  };

  const hasEvents = (history?.total_session_predictions ?? 0) > 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <img
              src="/affectsignal-symbol.png"
              alt="AffectSignal logo"
              className="h-5 w-auto object-contain"
            />
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#89F336]">
              AffectSignal · Session Log
            </p>
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Analysis History
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#A6A6B0]">
            Recent classification events tracked in backend memory for this session. Raw user text
            is intentionally not retained in session analytics, and history resets automatically
            when the backend restarts.
          </p>
        </div>

        {hasEvents && (
          <div className="flex items-center gap-2">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  disabled={clearing}
                  className="rounded-lg border border-white/[0.14] px-3.5 py-2 text-xs font-medium text-[#A6A6B0] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={clearing}
                  className="rounded-lg bg-[#E86F51] px-3.5 py-2 text-xs font-semibold text-[#0B0B0C] hover:opacity-90 disabled:opacity-50"
                >
                  {clearing ? 'Clearing...' : 'Confirm Clear'}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] px-4 py-2 text-xs font-medium text-[#A6A6B0] transition-colors hover:border-[#E86F51]/50 hover:text-[#F4B5A4]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear History
              </button>
            )}
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#E86F51]/40 bg-[#E86F51]/10 px-4 py-3 text-xs text-[#F4B5A4]"
        >
          {error}
        </div>
      )}

      {/* Filters */}
      <BlueprintCard className="space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEmotionFilter('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                emotionFilter === 'all'
                  ? 'bg-[#89F336] text-[#0B0B0C]'
                  : 'border border-white/[0.1] text-[#A6A6B0] hover:text-white'
              }`}
            >
              All Emotions
            </button>
            {EMOTION_ORDER.map((em) => {
              const meta = getEmotionMeta(em);
              const active = emotionFilter === em;
              return (
                <button
                  key={em}
                  type="button"
                  onClick={() => setEmotionFilter(em)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-[#0B0B0C]'
                      : 'border border-white/[0.1] text-[#A6A6B0] hover:text-white'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: active ? '#0B0B0C' : meta.color }}
                  />
                  {meta.label}
                </button>
              );
            })}
          </div>

          <div className="flex rounded-lg border border-white/[0.1] bg-[#0B0B0C] p-0.5">
            {(['all', 'single', 'bulk'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium capitalize transition-colors ${
                  typeFilter === t
                    ? 'bg-white/[0.12] text-white'
                    : 'text-[#7E7E88] hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {filteredEvents.length === 0 ? (
          <div className="flex h-56 flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.1] bg-[#0D0D0F] px-4 text-center">
            <p className="text-sm font-medium text-white/80">
              {hasEvents ? 'No events match your current filters' : 'Session history is empty'}
            </p>
            <p className="mt-1 max-w-sm text-xs text-[#7E7E88]">
              {hasEvents
                ? 'Adjust the emotion or input-type filter to inspect other recorded predictions.'
                : 'Analyze individual text entries or a CSV batch to populate recent prediction metadata.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08]">
                  <th className="py-2.5 pr-4 font-mono text-[11px] font-medium text-[#7E7E88]">
                    Event ID
                  </th>
                  <th className="px-4 py-2.5 font-mono text-[11px] font-medium text-[#7E7E88]">
                    Timestamp
                  </th>
                  <th className="px-4 py-2.5 font-mono text-[11px] font-medium text-[#7E7E88]">
                    Emotion
                  </th>
                  <th className="px-4 py-2.5 font-mono text-[11px] font-medium text-[#7E7E88]">
                    Source
                  </th>
                  <th className="px-4 py-2.5 text-right font-mono text-[11px] font-medium text-[#7E7E88]">
                    Length
                  </th>
                  <th className="py-2.5 pl-4 text-right font-mono text-[11px] font-medium text-[#7E7E88]">
                    Duration
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredEvents.map((ev) => {
                  const meta = getEmotionMeta(ev.emotion);
                  return (
                    <tr key={ev.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-4 font-mono text-xs text-[#7E7E88] tabular-nums">
                        {ev.id}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#D4D4DC] tabular-nums">
                        {formatDateTime(ev.timestamp)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="inline-flex items-center gap-2 font-mono text-xs font-medium"
                          style={{ color: meta.color }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: meta.color }}
                          />
                          {formatEmotionLabel(ev.emotion)}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs uppercase text-[#8E8E98]">
                        {ev.input_type}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#8E8E98] tabular-nums">
                        {ev.text_length.toLocaleString()} ch
                      </td>
                      <td className="py-3 pl-4 text-right font-mono text-xs text-[#D4D4DC] tabular-nums">
                        {ev.processing_time_ms.toFixed(2)} ms
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </BlueprintCard>
    </div>
  );
}
