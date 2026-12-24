import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Download,
  FileSpreadsheet,
  Loader2,
  Play,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { InlineBulkAnalytics } from '../components/InlineBulkAnalytics';
import { InlineAnalyticsSkeleton } from '../components/InlineLiveAnalytics';
import { BlueprintCard } from '../components/motion/BlueprintCard';
import { EMOTION_ORDER, formatEmotionLabel, getEmotionMeta } from '../constants/emotions';
import { emotiscopeApi } from '../services/api';
import { DataQualityProfilerCard } from '../components/DataQualityProfilerCard';
import type {
  AnalyticsDistribution,
  AnalyticsSummary,
  AnalyticsTimeline,
  BatchSummary,
  BulkPredictResponse,
  DataQualityProfile,
  HistoryEvent,
  TimelineRangeFilter,
} from '../types/emotiscope';
import { downloadCsv, parseCsvPreview, type ParsedCsvPreview } from '../utils/csv';

interface BulkCsvPageProps {
  batches: BatchSummary[];
  summary: AnalyticsSummary | null;
  distribution: AnalyticsDistribution | null;
  timeline: AnalyticsTimeline | null;
  timelineRange: TimelineRangeFilter;
  onTimelineRangeChange: (next: TimelineRangeFilter) => void;
  recentEvents: HistoryEvent[];
  has7dData: boolean;
  onPredictionComplete: () => Promise<void> | void;
}

const MAX_SIZE_BYTES = 10 * 1024 * 1024;

export function BulkCsvPage({
  batches,
  summary,
  distribution,
  timeline,
  timelineRange,
  onTimelineRangeChange,
  recentEvents,
  has7dData,
  onPredictionComplete,
}: BulkCsvPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ParsedCsvPreview | null>(null);
  const [selectedColumn, setSelectedColumn] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [batchResult, setBatchResult] = useState<BulkPredictResponse | null>(null);
  const [emotionFilter, setEmotionFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dqProfile, setDqProfile] = useState<DataQualityProfile | null>(null);
  const [dqLoading, setDqLoading] = useState(false);

  useEffect(() => {
    if (!file || !selectedColumn) {
      setDqProfile(null);
      return;
    }
    let active = true;
    setDqLoading(true);
    emotiscopeApi
      .getDataQualityProfile(file, selectedColumn)
      .then((res) => {
        if (active) setDqProfile(res);
      })
      .catch(() => {
        if (active) setDqProfile(null);
      })
      .finally(() => {
        if (active) setDqLoading(false);
      });
    return () => {
      active = false;
    };
  }, [file, selectedColumn]);


  const handleFileSelected = async (incoming: File | undefined) => {
    if (!incoming) return;
    setError(null);
    setBatchResult(null);
    setEmotionFilter('all');
    setSearchQuery('');

    if (!incoming.name.toLowerCase().endsWith('.csv')) {
      setError('Invalid file type. Please upload a .csv file.');
      return;
    }
    if (incoming.size === 0) {
      setError('The selected CSV file is empty.');
      return;
    }
    if (incoming.size > MAX_SIZE_BYTES) {
      setError('CSV file exceeds the 10 MB maximum upload limit.');
      return;
    }

    try {
      const content = await incoming.text();
      const parsed = parseCsvPreview(content, 6);
      if (parsed.headers.length === 0 || parsed.totalRowCount === 0) {
        setError('Could not detect any header columns or data rows in this CSV.');
        return;
      }

      setFile(incoming);
      setPreview(parsed);
      const guess = parsed.headers.find((h) =>
        /text|message|comment|review|sentence|content|body/i.test(h)
      );
      setSelectedColumn(guess || parsed.headers[0]);
    } catch {
      setError('Failed to read the selected CSV file.');
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    void handleFileSelected(e.dataTransfer.files[0]);
  };

  const handleProcess = async () => {
    if (!file || !selectedColumn) return;
    setProcessing(true);
    setProgress(18);
    setError(null);

    const timer = window.setInterval(() => {
      setProgress((prev) => (prev < 88 ? prev + Math.max(2, Math.round((90 - prev) * 0.25)) : prev));
    }, 180);

    try {
      const response = await emotiscopeApi.predictBulkCsv(file, selectedColumn);
      setProgress(100);
      setBatchResult(response);
      setEmotionFilter('all');
      setSearchQuery('');
      await onPredictionComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk CSV classification failed.');
      setProgress(0);
    } finally {
      window.clearInterval(timer);
      setProcessing(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setPreview(null);
    setSelectedColumn('');
    setBatchResult(null);
    setError(null);
    setProgress(0);
    setEmotionFilter('all');
    setSearchQuery('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleServerDownload = (type: 'csv' | 'filtered' | 'failed' | 'pdf', scope?: string) => {
    if (!batchResult) return;
    const url = emotiscopeApi.getExportUrl(type, batchResult.batch_id, emotionFilter, scope);
    window.open(url, '_blank');
  };

  const filteredRows = useMemo(() => {
    if (!batchResult) return [];
    const needle = searchQuery.trim().toLowerCase();
    return batchResult.results.filter((row) => {
      const matchesEmotion = emotionFilter === 'all' || row.emotion === emotionFilter;
      const matchesText = !needle || row.text.toLowerCase().includes(needle);
      return matchesEmotion && matchesText;
    });
  }, [batchResult, emotionFilter, searchQuery]);

  const handleDownload = () => {
    if (!batchResult) return;
    downloadCsv(
      `affectsignal_${batchResult.batch_id}_results.csv`,
      ['row_index', 'text', 'predicted_emotion', 'processing_time_ms'],
      filteredRows.map((row) => [
        row.row_index,
        row.text,
        row.emotion,
        row.processing_time_ms,
      ])
    );
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <img
            src="/affectsignal-symbol.png"
            alt="AffectSignal logo"
            className="h-5 w-auto object-contain"
          />
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#89F336]">
            AffectSignal · Bulk Classification
          </p>
        </div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Bulk CSV Emotion Analysis
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#A6A6B0]">
          Upload CSV files up to 10 MB, choose the text column, classify records in memory using
          the existing Linear SVM model, and explore batch and combined session analytics directly
          below the results. Files are never stored permanently.
        </p>
      </div>

      {/* Upload Dropzone */}
      <BlueprintCard className="p-6">
        {!file ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-14 text-center transition-colors ${
              dragging
                ? 'border-[#89F336] bg-[#89F336]/[0.06]'
                : 'border-white/[0.12] bg-[#0B0B0C] hover:border-white/[0.26]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => void handleFileSelected(e.target.files?.[0])}
            />
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.1] bg-[#141416] text-[#89F336]">
              <UploadCloud className="h-6 w-6" />
            </div>
            <p className="mt-4 font-display text-lg font-medium text-white">
              Drop a CSV file here, or click to browse
            </p>
            <p className="mt-1 font-mono text-xs text-[#7E7E88]">
              .csv only · Max 10 MB · Up to 10,000 rows per batch
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#89F336]/35 bg-[#89F336]/10 text-[#89F336]">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{file.name}</p>
                  <p className="font-mono text-xs text-[#7E7E88] tabular-nums">
                    {(file.size / 1024).toFixed(1)} KB ·{' '}
                    {preview?.totalRowCount.toLocaleString() ?? 0} data rows ·{' '}
                    {preview?.headers.length ?? 0} columns
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleReset}
                disabled={processing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] px-3.5 py-2 text-xs font-medium text-[#A6A6B0] hover:border-white/[0.25] hover:text-white disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove File
              </button>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="w-full max-w-xs space-y-2">
                <label
                  htmlFor="csv-column-select"
                  className="block text-xs font-medium text-[#A6A6B0]"
                >
                  Select Text Column
                </label>
                <select
                  id="csv-column-select"
                  value={selectedColumn}
                  onChange={(e) => setSelectedColumn(e.target.value)}
                  disabled={processing}
                  className="w-full rounded-lg border border-white/[0.12] bg-[#0B0B0C] px-3.5 py-2.5 text-sm text-white focus:border-[#89F336]/65 focus:outline-none"
                >
                  {preview?.headers.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleProcess}
                disabled={processing || !selectedColumn}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#89F336] px-5 py-2.5 text-sm font-semibold text-[#0B0B0C] transition-colors hover:bg-[#9FF759] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing CSV...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Analyze
                  </>
                )}
              </button>
            </div>

            {(processing || progress === 100) && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[11px] text-[#A6A6B0] tabular-nums">
                  <span>{processing ? 'Running vectorized inference...' : 'Batch complete'}</span>
                  <span>{progress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.25 }}
                    className="h-full rounded-full bg-[#89F336]"
                  />
                </div>
              </div>
            )}

            {file && (
              <div className="pt-2">
                <DataQualityProfilerCard profile={dqProfile} loading={dqLoading} />
              </div>
            )}

            {preview && !batchResult && (
              <div className="space-y-2">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#6E6E78]">
                  Preview (first {preview.rows.length} rows)
                </p>
                <div className="overflow-x-auto rounded-lg border border-white/[0.08]">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="bg-[#0D0D0F]">
                      <tr>
                        {preview.headers.map((h) => (
                          <th
                            key={h}
                            className={`px-3.5 py-2.5 font-mono text-[11px] font-medium whitespace-nowrap ${
                              h === selectedColumn ? 'text-[#89F336]' : 'text-[#8E8E98]'
                            }`}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {preview.rows.map((r, rIdx) => (
                        <tr key={rIdx} className="hover:bg-white/[0.02]">
                          {preview.headers.map((h, cIdx) => (
                            <td
                              key={`${rIdx}-${h}`}
                              className={`max-w-[280px] truncate px-3.5 py-2.5 ${
                                h === selectedColumn ? 'text-white' : 'text-[#7E7E88]'
                              }`}
                            >
                              {r[cIdx] ?? ''}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-[#E86F51]/40 bg-[#E86F51]/10 px-3.5 py-2.5 text-xs text-[#F4B5A4]"
          >
            {error}
          </div>
        )}
      </BlueprintCard>

      {/* Inline Loading Skeleton while processing */}
      <AnimatePresence mode="wait">
        {processing && !batchResult && (
          <motion.div
            key="bulk-loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <InlineAnalyticsSkeleton />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sections A, B, and C — Summary, Inline Batch/Session Analytics, Results Table, and Activity */}
      {batchResult && (
        <div className="space-y-10">
          <InlineBulkAnalytics
            batchResult={batchResult}
            batches={batches}
            summary={summary}
            distribution={distribution}
            timeline={timeline}
            timelineRange={timelineRange}
            onTimelineRangeChange={onTimelineRangeChange}
            recentEvents={recentEvents}
            has7dData={has7dData}
          />

          {/* Interactive Prediction Results Table */}
          <BlueprintCard className="space-y-6 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
              <div className="space-y-1">
                <h2 className="font-display text-xl font-semibold text-white">
                  Prediction Results Table — {batchResult.batch_label}
                </h2>
                <p className="font-mono text-xs text-[#A6A6B0] tabular-nums">
                  {batchResult.batch_id} · {batchResult.processed_count.toLocaleString()} classified ·{' '}
                  {batchResult.skipped_empty_count.toLocaleString()} skipped empty ·{' '}
                  {batchResult.total_processing_time_ms.toFixed(2)} ms total
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleServerDownload('csv', 'all')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#89F336] px-4 py-2 text-xs font-semibold text-[#0B0B0C] transition-colors hover:bg-[#9FF759]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Results (CSV)
                </button>

                <button
                  type="button"
                  onClick={() => handleServerDownload('pdf')}
                  className="inline-flex items-center gap-2 rounded-lg border border-[#89F336]/40 bg-[#89F336]/10 px-4 py-2 text-xs font-semibold text-[#89F336] transition-colors hover:bg-[#89F336]/20"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Download Summary Report (PDF)
                </button>

                {emotionFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => handleServerDownload('filtered', emotionFilter)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.15] bg-[#141416] px-3.5 py-2 text-xs font-medium text-white hover:border-white/[0.3]"
                  >
                    Download Filtered ({emotionFilter})
                  </button>
                )}

                {batchResult.skipped_empty_count > 0 && (
                  <button
                    type="button"
                    onClick={() => handleServerDownload('failed')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E86F51]/40 bg-[#E86F51]/10 px-3.5 py-2 text-xs font-medium text-[#F4B5A4] hover:bg-[#E86F51]/20"
                  >
                    Download Failed / Skipped ({batchResult.skipped_empty_count})
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEmotionFilter('all')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    emotionFilter === 'all'
                      ? 'bg-[#89F336] text-[#0B0B0C]'
                      : 'border border-white/[0.1] text-[#A6A6B0] hover:text-white'
                  }`}
                >
                  All ({batchResult.processed_count.toLocaleString()})
                </button>
                {EMOTION_ORDER.map((em) => {
                  const count = batchResult.batch_distribution[em] ?? 0;
                  if (count === 0) return null;
                  const active = emotionFilter === em;
                  const meta = getEmotionMeta(em);
                  return (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setEmotionFilter(em)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-white text-[#0B0B0C]'
                          : 'border border-white/[0.1] text-[#A6A6B0] hover:text-white'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-sm"
                        style={{ backgroundColor: active ? '#0B0B0C' : meta.color }}
                      />
                      {meta.label} ({count.toLocaleString()})
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full max-w-xs">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6E78]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter classified text..."
                  aria-label="Filter classified text"
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0B0B0C] py-2 pr-3 pl-9 text-xs text-white placeholder-[#5D5D66] focus:border-[#89F336]/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="max-h-[460px] overflow-auto rounded-lg border border-white/[0.08]">
              {filteredRows.length === 0 ? (
                <div className="flex h-36 items-center justify-center px-4 text-center text-xs text-[#8E8E98]">
                  No rows match your current emotion or text filter.
                </div>
              ) : (
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="sticky top-0 bg-[#0D0D0F]">
                    <tr>
                      <th className="w-16 px-4 py-3 font-mono text-[11px] font-medium text-[#7E7E88]">
                        Row
                      </th>
                      <th className="px-4 py-3 font-mono text-[11px] font-medium text-[#7E7E88]">
                        Text
                      </th>
                      <th className="w-36 px-4 py-3 font-mono text-[11px] font-medium text-[#7E7E88]">
                        Emotion
                      </th>
                      <th className="w-28 px-4 py-3 text-right font-mono text-[11px] font-medium text-[#7E7E88]">
                        Time
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {filteredRows.map((row) => {
                      const meta = getEmotionMeta(row.emotion);
                      return (
                        <tr
                          key={`${row.row_index}-${row.emotion}`}
                          className="hover:bg-white/[0.02]"
                        >
                          <td className="px-4 py-3 font-mono text-xs text-[#6E6E78] tabular-nums">
                            {row.row_index}
                          </td>
                          <td className="max-w-xl px-4 py-3 text-xs leading-relaxed text-[#D4D4DC]">
                            {row.text}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className="font-mono text-xs font-medium"
                              style={{ color: meta.color }}
                            >
                              {formatEmotionLabel(row.emotion)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-xs text-[#7E7E88] tabular-nums">
                            {row.processing_time_ms.toFixed(2)} ms
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </BlueprintCard>
        </div>
      )}
    </div>
  );
}
