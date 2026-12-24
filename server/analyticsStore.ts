import crypto from 'node:crypto';
import {
  CANONICAL_EMOTIONS,
  EmotionLabel,
  MAX_BATCHES_RETAINED,
  MAX_HISTORY_EVENTS,
} from './types.js';

export interface HistoryEvent {
  id: string;
  timestamp: string;
  emotion: EmotionLabel | string;
  processing_time_ms: number;
  input_type: 'single' | 'bulk';
  text_length: number;
  batch_id?: string | null;
  text?: string;
  corrected_emotion?: string | null;
}

export interface BatchRowItem {
  record_id: number;
  original_columns: Record<string, string>;
  text: string;
  predicted_emotion: string;
  predicted_label: number;
  processing_status: 'success' | 'skipped' | 'failed';
  error_reason: string;
  processing_time_ms: number;
  corrected_emotion: string | null;
}

export interface BatchSummary {
  batch_id: string;
  batch_number: number;
  label: string;
  timestamp: string;
  total_rows?: number;
  total_processed: number;
  skipped_empty_count: number;
  total_processing_time_ms: number;
  average_processing_time_ms: number;
  dominant_emotion: string | null;
  counts: Record<EmotionLabel, number>;
  percentages: Record<EmotionLabel, number>;
  rows?: BatchRowItem[];
}

export class AnalyticsStore {
  private events: HistoryEvent[] = [];
  private batches: BatchSummary[] = [];
  private batchCounter = 0;
  private emotionCounts: Record<EmotionLabel, number> = {
    sadness: 0,
    joy: 0,
    love: 0,
    anger: 0,
    fear: 0,
    surprise: 0,
  };
  private singleCounts: Record<EmotionLabel, number> = {
    sadness: 0,
    joy: 0,
    love: 0,
    anger: 0,
    fear: 0,
    surprise: 0,
  };
  private bulkCounts: Record<EmotionLabel, number> = {
    sadness: 0,
    joy: 0,
    love: 0,
    anger: 0,
    fear: 0,
    surprise: 0,
  };
  private totalCount = 0;
  private singleCount = 0;
  private bulkCount = 0;
  private totalProcessingMs = 0;
  private sessionStartedAt = new Date().toISOString();
  private lastUpdatedAt: string | null = null;

  private generateId(): string {
    return crypto.randomBytes(6).toString('hex');
  }

  public record(
    emotion: EmotionLabel,
    processingTimeMs: number,
    inputType: 'single' | 'bulk' = 'single',
    textLength = 0,
    batchId?: string | null,
    text?: string
  ): HistoryEvent {
    const now = new Date().toISOString();
    const event: HistoryEvent = {
      id: this.generateId(),
      timestamp: now,
      emotion,
      processing_time_ms: Number(processingTimeMs.toFixed(3)),
      input_type: inputType,
      text_length: textLength,
      batch_id: batchId || null,
      text: text || undefined,
    };

    this.appendEvent(event);
    return event;
  }

  private appendEvent(event: HistoryEvent) {
    this.totalCount += 1;
    const em = event.emotion as EmotionLabel;
    if (this.emotionCounts[em] !== undefined) {
      this.emotionCounts[em] += 1;
    }
    this.totalProcessingMs += event.processing_time_ms;

    if (event.input_type === 'bulk') {
      this.bulkCount += 1;
      if (this.bulkCounts[em] !== undefined) {
        this.bulkCounts[em] += 1;
      }
    } else {
      this.singleCount += 1;
      if (this.singleCounts[em] !== undefined) {
        this.singleCounts[em] += 1;
      }
    }

    this.lastUpdatedAt = event.timestamp;
    this.events.push(event);
    if (this.events.length > MAX_HISTORY_EVENTS) {
      this.events = this.events.slice(-MAX_HISTORY_EVENTS);
    }
  }

  public recordDetailedBatch(params: {
    records: Array<Record<string, string>>;
    textColumn: string;
    validIndices: number[];
    preds: Array<{
      row_index: number;
      text: string;
      emotion: EmotionLabel;
      class_id: number;
      character_count: number;
      processing_time_ms: number;
    }>;
    label?: string;
    totalProcessingTimeMs: number;
    skippedEmptyCount: number;
  }): BatchSummary {
    const now = new Date().toISOString();
    const batchId = `batch_${this.generateId().slice(0, 8)}`;
    this.batchCounter += 1;
    const batchNumber = this.batchCounter;
    const displayLabel = (params.label || '').trim().slice(0, 48) || `Batch ${batchNumber}`;

    const batchCounts: Record<EmotionLabel, number> = {
      sadness: 0,
      joy: 0,
      love: 0,
      anger: 0,
      fear: 0,
      surprise: 0,
    };

    const rowsData: BatchRowItem[] = [];
    const validSet = new Set(params.validIndices);

    for (let idx = 0; idx < params.records.length; idx += 1) {
      const origCols = params.records[idx];
      const txt = (origCols[params.textColumn] || '').trim();

      if (validSet.has(idx)) {
        const predPos = params.validIndices.indexOf(idx);
        const pred = params.preds[predPos];
        const em = pred.emotion;
        batchCounts[em] += 1;

        rowsData.push({
          record_id: idx + 1,
          original_columns: origCols,
          text: txt,
          predicted_emotion: em,
          predicted_label: pred.class_id,
          processing_status: 'success',
          error_reason: '',
          processing_time_ms: pred.processing_time_ms,
          corrected_emotion: null,
        });

        const ev: HistoryEvent = {
          id: this.generateId(),
          timestamp: now,
          emotion: em,
          processing_time_ms: pred.processing_time_ms,
          input_type: 'bulk',
          text_length: pred.character_count,
          batch_id: batchId,
          text: txt,
        };
        this.appendEvent(ev);
      } else {
        const reason = !txt
          ? 'Skipped: empty or whitespace text'
          : 'Failed: parsing or encoding error';
        rowsData.push({
          record_id: idx + 1,
          original_columns: origCols,
          text: txt,
          predicted_emotion: 'N/A',
          predicted_label: -1,
          processing_status: !txt ? 'skipped' : 'failed',
          error_reason: reason,
          processing_time_ms: 0,
          corrected_emotion: null,
        });
      }
    }

    const totalItems = params.validIndices.length;
    const pctsDict: Record<EmotionLabel, number> = {
      sadness: 0,
      joy: 0,
      love: 0,
      anger: 0,
      fear: 0,
      surprise: 0,
    };
    let maxCount = -1;
    let dominant: string | null = null;

    CANONICAL_EMOTIONS.forEach((em) => {
      const c = batchCounts[em];
      pctsDict[em] = totalItems > 0 ? Number(((c / totalItems) * 100).toFixed(2)) : 0;
      if (c > maxCount) {
        maxCount = c;
        dominant = c > 0 ? em : null;
      }
    });

    const batchSummary: BatchSummary = {
      batch_id: batchId,
      batch_number: batchNumber,
      label: displayLabel,
      timestamp: now,
      total_rows: params.records.length,
      total_processed: totalItems,
      skipped_empty_count: params.skippedEmptyCount,
      total_processing_time_ms: Number(params.totalProcessingTimeMs.toFixed(3)),
      average_processing_time_ms: Number((params.totalProcessingTimeMs / Math.max(totalItems, 1)).toFixed(3)),
      dominant_emotion: dominant,
      counts: batchCounts,
      percentages: pctsDict,
      rows: rowsData,
    };

    this.batches.push(batchSummary);
    if (this.batches.length > MAX_BATCHES_RETAINED) {
      this.batches = this.batches.slice(-MAX_BATCHES_RETAINED);
    }

    return batchSummary;
  }

  public getSummary() {
    const total = this.totalCount;
    const joyCount = this.emotionCounts.joy;
    const sadnessCount = this.emotionCounts.sadness;
    const diversity = CANONICAL_EMOTIONS.filter((em) => this.emotionCounts[em] > 0).length;
    const avgMs = total > 0 ? this.totalProcessingMs / total : 0;

    const pcts: Record<string, number> = {};
    let dominant: string | null = null;
    let mostFrequentCount = 0;

    CANONICAL_EMOTIONS.forEach((em) => {
      const count = this.emotionCounts[em];
      pcts[em] = total > 0 ? Number(((count / total) * 100).toFixed(2)) : 0;
      if (count > mostFrequentCount) {
        mostFrequentCount = count;
        dominant = em;
      }
    });

    return {
      scope: 'live_session' as const,
      total_texts_analyzed: total,
      joy_detections: joyCount,
      sadness_detections: sadnessCount,
      most_frequent_emotion: dominant,
      dominant_emotion: dominant,
      most_frequent_count: mostFrequentCount,
      emotion_diversity: diversity,
      total_emotion_classes: CANONICAL_EMOTIONS.length,
      average_processing_time_ms: Number(avgMs.toFixed(3)),
      single_count: this.singleCount,
      bulk_count: this.bulkCount,
      batch_count: this.batches.length,
      emotion_counts: { ...this.emotionCounts },
      emotion_percentages: pcts,
      session_started_at: this.sessionStartedAt,
      last_updated_at: this.lastUpdatedAt,
    };
  }

  public getDistribution(source = 'all') {
    const norm = (source || 'all').toLowerCase();
    let counts = this.emotionCounts;
    let total = this.totalCount;

    if (norm === 'single') {
      counts = this.singleCounts;
      total = this.singleCount;
    } else if (norm === 'bulk') {
      counts = this.bulkCounts;
      total = this.bulkCount;
    }

    let dominant: string | null = null;
    let maxC = 0;

    const items = CANONICAL_EMOTIONS.map((em) => {
      const count = counts[em];
      const percentage = total > 0 ? Number(((count / total) * 100).toFixed(2)) : 0;
      if (count > maxC) {
        maxC = count;
        dominant = em;
      }
      return {
        emotion: em,
        count,
        percentage,
      };
    });

    return {
      scope: 'live_session' as const,
      source: norm as 'all' | 'single' | 'bulk',
      total,
      dominant_emotion: dominant,
      distribution: items,
    };
  }

  public getTimeline(range = 'session', maxBuckets = 36) {
    const norm = (range || 'session').toLowerCase();
    const now = Date.now();
    let cutoff = 0;

    if (norm === 'hour') {
      cutoff = now - 60 * 60 * 1000;
    } else if (norm === '24h') {
      cutoff = now - 24 * 60 * 60 * 1000;
    } else if (norm === '7d') {
      cutoff = now - 7 * 24 * 60 * 60 * 1000;
    }

    const filtered = cutoff > 0
      ? this.events.filter((ev) => Date.parse(ev.timestamp) >= cutoff)
      : [...this.events];

    if (filtered.length === 0) {
      return {
        scope: 'live_session' as const,
        range: norm,
        total_events: 0,
        granularity: 'event' as const,
        timeline: [],
      };
    }

    const firstTs = Date.parse(filtered[0].timestamp);
    const lastTs = Date.parse(filtered[filtered.length - 1].timestamp);
    const spanSeconds = (lastTs - firstTs) / 1000;

    let granularity: 'event' | 'second' | 'minute' | 'hour' = 'second';
    if (norm === '7d' && spanSeconds > 86400) {
      granularity = 'hour';
    } else if (spanSeconds > 120) {
      granularity = 'minute';
    }

    const bucketMap = new Map<string, {
      bucket: string;
      timestamp: string;
      count: number;
      cumulative: number;
      sadness: number;
      joy: number;
      love: number;
      anger: number;
      fear: number;
      surprise: number;
    }>();

    let cumulative = 0;
    for (const ev of filtered) {
      const d = new Date(ev.timestamp);
      let label = d.toLocaleTimeString([], { hour12: false });
      if (granularity === 'hour') {
        label = `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:00`;
      } else if (granularity === 'minute') {
        label = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      }

      let b = bucketMap.get(label);
      if (!b) {
        b = {
          bucket: label,
          timestamp: ev.timestamp,
          count: 0,
          cumulative: 0,
          sadness: 0,
          joy: 0,
          love: 0,
          anger: 0,
          fear: 0,
          surprise: 0,
        };
        bucketMap.set(label, b);
      }
      cumulative += 1;
      b.count += 1;
      b.cumulative = cumulative;

      const em = ev.emotion as EmotionLabel;
      if (b[em] !== undefined) {
        b[em] += 1;
      }
    }

    const timeline = Array.from(bucketMap.values()).slice(-maxBuckets);

    return {
      scope: 'live_session' as const,
      range: norm,
      total_events: filtered.length,
      granularity,
      timeline,
    };
  }

  public getBatches() {
    return {
      scope: 'live_session' as const,
      total_batches: this.batches.length,
      batches: [...this.batches],
      stores_files: false,
    };
  }

  public getBatch(batchId?: string | null): BatchSummary | null {
    if (this.batches.length === 0) return null;
    if (!batchId) return this.batches[this.batches.length - 1];
    return this.batches.find((b) => b.batch_id === batchId) || null;
  }

  public recordCorrection(predictionId: string, correctedEmotion: string): boolean {
    const clean = correctedEmotion.trim().toLowerCase();
    const ev = this.events.find((e) => e.id === predictionId);
    if (ev) {
      ev.corrected_emotion = clean;
    }
    // Also check batches
    for (const b of this.batches) {
      if (b.rows) {
        for (const r of b.rows) {
          if (String(r.record_id) === predictionId) {
            r.corrected_emotion = clean;
            return true;
          }
        }
      }
    }
    return Boolean(ev);
  }

  public getHistory(params?: {
    limit?: number;
    emotion?: string;
    inputType?: string;
  }) {
    const limit = Math.max(1, Math.min(params?.limit || 100, MAX_HISTORY_EVENTS));
    const emotionFilter = params?.emotion && params.emotion !== 'all'
      ? params.emotion.toLowerCase()
      : null;
    const typeFilter = params?.inputType && params.inputType !== 'all'
      ? params.inputType.toLowerCase()
      : null;

    const filtered = [...this.events]
      .reverse()
      .filter((ev) => {
        if (emotionFilter && ev.emotion.toLowerCase() !== emotionFilter) return false;
        if (typeFilter && ev.input_type.toLowerCase() !== typeFilter) return false;
        return true;
      });

    return {
      scope: 'live_session' as const,
      total_session_predictions: this.totalCount,
      retained_events: this.events.length,
      filtered_count: filtered.length,
      events: filtered.slice(0, limit),
      stores_raw_text: false,
    };
  }

  public clear() {
    const clearedCount = this.totalCount;
    const clearedBatches = this.batches.length;

    this.events = [];
    this.batches = [];
    this.batchCounter = 0;
    this.totalCount = 0;
    this.singleCount = 0;
    this.bulkCount = 0;
    this.totalProcessingMs = 0;
    CANONICAL_EMOTIONS.forEach((em) => {
      this.emotionCounts[em] = 0;
      this.singleCounts[em] = 0;
      this.bulkCounts[em] = 0;
    });
    this.sessionStartedAt = new Date().toISOString();
    this.lastUpdatedAt = null;

    return {
      cleared: true,
      cleared_count: clearedCount,
      cleared_batches: clearedBatches,
      session_started_at: this.sessionStartedAt,
    };
  }
}

export const analyticsStore = new AnalyticsStore();
