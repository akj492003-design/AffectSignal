import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { analyticsStore } from './analyticsStore.js';
import { emotionEngine } from './emotionEngine.js';
import { generateCsvExport, generatePdfReport } from './exportService.js';
import {
  computeConfusionMatrix,
  loadConfusionMatrix,
  loadModelPerformance,
} from './researchService.js';
import {
  CANONICAL_EMOTIONS,
  MAX_BULK_ROWS,
  MAX_CSV_BYTES,
  MAX_CSV_MB,
  MAX_TEXT_LENGTH,
} from './types.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_CSV_BYTES,
  },
});

export const apiRouter = Router();

function parseCsvBuffer(buffer: Buffer): { headers: string[]; records: Array<Record<string, string>> } {
  let text = buffer.toString('utf-8');
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
  }

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { headers: [], records: [] };
  }

  const parseLine = (line: string): string[] => {
    const res: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i += 1) {
      const char = line[i];
      if (char === '"' || char === "'") {
        if (inQuotes && line[i + 1] === char) {
          current += char;
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        res.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    res.push(current.trim());
    return res;
  };

  const headers = parseLine(lines[0]);
  const records: Array<Record<string, string>> = [];

  for (let i = 1; i < lines.length; i += 1) {
    const parts = parseLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = parts[idx] !== undefined ? parts[idx] : '';
    });
    records.push(row);
  }

  return { headers, records };
}

// Health check
apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    model_loaded: true,
    service: 'AffectSignal Inference API',
  });
});

// Model Info
apiRouter.get('/model/info', (_req: Request, res: Response) => {
  res.json(emotionEngine.getModelInfo());
});

// Model Performance & Research Evaluation
apiRouter.get('/model/performance', (_req: Request, res: Response) => {
  res.json(loadModelPerformance());
});

// Confusion Matrix
apiRouter.get('/model/confusion-matrix', (_req: Request, res: Response) => {
  res.json(loadConfusionMatrix());
});

// Feature Importance
apiRouter.get('/model/feature-importance', (req: Request, res: Response) => {
  const emotion = String(req.query.emotion || 'joy');
  const limit = req.query.limit ? Number(req.query.limit) : 10;
  try {
    const payload = emotionEngine.getFeatureImportance(emotion, limit);
    res.json(payload);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Single Prediction
apiRouter.post('/predict', (req: Request, res: Response) => {
  const payload = req.body;
  if (!payload || typeof payload !== 'object' || typeof payload.text !== 'string') {
    res.status(400).json({ error: "Request body must be JSON containing a 'text' field." });
    return;
  }

  try {
    const result = emotionEngine.predict(payload.text);
    const event = analyticsStore.record(
      result.emotion,
      result.processing_time_ms,
      'single',
      result.character_count,
      null,
      result.text
    );

    res.json({
      ...result,
      prediction_id: event.id,
      timestamp: event.timestamp,
    });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Bulk Prediction (CSV upload or JSON texts)
apiRouter.post(
  '/predict/bulk',
  upload.single('file'),
  (req: Request, res: Response) => {
    // Case 1: CSV upload
    if (req.file) {
      if (!req.file.buffer || req.file.buffer.length === 0) {
        res.status(400).json({ error: 'The uploaded CSV file is empty.' });
        return;
      }
      if (req.file.buffer.length > MAX_CSV_BYTES) {
        res.status(413).json({ error: `CSV file exceeds the ${MAX_CSV_MB} MB limit.` });
        return;
      }

      const { headers, records } = parseCsvBuffer(req.file.buffer);
      if (records.length === 0) {
        res.status(400).json({ error: 'The CSV file contains no data rows.' });
        return;
      }
      if (records.length > MAX_BULK_ROWS) {
        res.status(400).json({
          error: `CSV exceeds the maximum limit of ${MAX_BULK_ROWS.toLocaleString()} rows per batch.`,
        });
        return;
      }

      let textColumn = String(req.body.text_column || '').trim();
      if (!textColumn || !headers.includes(textColumn)) {
        textColumn = headers[0];
      }

      const validIndices: number[] = [];
      const textsToPredict: string[] = [];

      records.forEach((row, idx) => {
        const raw = (row[textColumn] || '').trim().slice(0, MAX_TEXT_LENGTH);
        if (raw) {
          validIndices.push(idx);
          textsToPredict.push(raw);
        }
      });

      const skippedCount = records.length - validIndices.length;
      if (validIndices.length === 0) {
        res.status(400).json({
          error: `Column '${textColumn}' contains no non-empty text rows.`,
        });
        return;
      }

      const { results: preds, total_processing_time_ms: totalMs } =
        emotionEngine.predictBatch(textsToPredict);

      const rawLabel = req.file.originalname ? req.file.originalname.replace(/\.[^/.]+$/, '').slice(0, 40) : undefined;

      const batchSummary = analyticsStore.recordDetailedBatch({
        records,
        textColumn,
        validIndices,
        preds,
        label: rawLabel,
        totalProcessingTimeMs: totalMs,
        skippedEmptyCount: skippedCount,
      });

      const successfulResults = (batchSummary.rows || [])
        .filter((r) => r.processing_status === 'success')
        .map((r) => ({
          row_index: r.record_id,
          text: r.text,
          emotion: r.predicted_emotion,
          processing_time_ms: r.processing_time_ms,
          processing_status: r.processing_status,
        }));

      res.json({
        batch_id: batchSummary.batch_id,
        batch_label: batchSummary.label,
        total_rows: records.length,
        processed_count: successfulResults.length,
        skipped_empty_count: skippedCount,
        text_column: textColumn,
        total_processing_time_ms: totalMs,
        average_processing_time_ms: batchSummary.average_processing_time_ms,
        batch_distribution: batchSummary.counts,
        results: successfulResults,
      });
      return;
    }

    // Case 2: JSON texts
    const payload = req.body;
    if (!payload || !Array.isArray(payload.texts)) {
      res.status(400).json({ error: "Upload a CSV file or send JSON with a 'texts' array." });
      return;
    }

    const rawList = payload.texts;
    if (rawList.length === 0) {
      res.status(400).json({ error: "The 'texts' array cannot be empty." });
      return;
    }
    if (rawList.length > MAX_BULK_ROWS) {
      res.status(400).json({
        error: `Batch exceeds maximum limit of ${MAX_BULK_ROWS.toLocaleString()} entries.`,
      });
      return;
    }

    const records = rawList.map((t: unknown) => ({ text: String(t ?? '') }));
    const textColumn = 'text';
    const validIndices: number[] = [];
    const textsToPredict: string[] = [];

    records.forEach((row: { text: string }, idx: number) => {
      const trimmed = row.text.trim();
      if (trimmed) {
        validIndices.push(idx);
        textsToPredict.push(trimmed);
      }
    });

    const skippedCount = records.length - validIndices.length;
    if (validIndices.length === 0) {
      res.status(400).json({ error: 'No valid non-empty text entries were provided.' });
      return;
    }

    const { results: preds, total_processing_time_ms: totalMs } =
      emotionEngine.predictBatch(textsToPredict);

    const safeLabel = typeof payload.batch_label === 'string' ? payload.batch_label : undefined;

    const batchSummary = analyticsStore.recordDetailedBatch({
      records,
      textColumn,
      validIndices,
      preds,
      label: safeLabel,
      totalProcessingTimeMs: totalMs,
      skippedEmptyCount: skippedCount,
    });

    const successfulResults = (batchSummary.rows || [])
      .filter((r) => r.processing_status === 'success')
      .map((r) => ({
        row_index: r.record_id,
        text: r.text,
        emotion: r.predicted_emotion,
        processing_time_ms: r.processing_time_ms,
        processing_status: r.processing_status,
      }));

    res.json({
      batch_id: batchSummary.batch_id,
      batch_label: batchSummary.label,
      total_rows: rawList.length,
      processed_count: successfulResults.length,
      skipped_empty_count: skippedCount,
      total_processing_time_ms: totalMs,
      average_processing_time_ms: batchSummary.average_processing_time_ms,
      batch_distribution: batchSummary.counts,
      results: successfulResults,
    });
  }
);

// Prediction Explanation
apiRouter.post('/predict/explain', (req: Request, res: Response) => {
  const payload = req.body;
  if (!payload || typeof payload !== 'object' || typeof payload.text !== 'string') {
    res.status(400).json({ error: "Request body must be JSON containing a 'text' field." });
    return;
  }

  try {
    const explanation = emotionEngine.getExplanation(payload.text);
    res.json(explanation);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Review Assessment
apiRouter.post('/review/assess', (req: Request, res: Response) => {
  const payload = req.body;
  if (!payload || typeof payload !== 'object' || typeof payload.text !== 'string') {
    res.status(400).json({ error: "Request body must be JSON containing a 'text' field." });
    return;
  }

  try {
    const assessment = emotionEngine.assessReview(payload.text);
    res.json(assessment);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

// Review Correct
apiRouter.post('/review/correct', (req: Request, res: Response) => {
  const payload = req.body;
  if (
    !payload ||
    typeof payload !== 'object' ||
    !payload.prediction_id ||
    !payload.corrected_emotion
  ) {
    res.status(400).json({
      error: 'Request body must contain prediction_id and corrected_emotion.',
    });
    return;
  }

  const predId = String(payload.prediction_id);
  const corr = String(payload.corrected_emotion).trim().toLowerCase();
  const success = analyticsStore.recordCorrection(predId, corr);

  res.json({
    success,
    prediction_id: predId,
    corrected_emotion: corr,
  });
});

// Prediction Explorer
apiRouter.get('/predictions', (req: Request, res: Response) => {
  const limit = Number(req.query.limit || 100);
  const offset = Number(req.query.offset || 0);
  const emotion = req.query.emotion ? String(req.query.emotion) : undefined;
  const inputType = req.query.input_type ? String(req.query.input_type) : undefined;
  const reviewStatus = req.query.review_status ? String(req.query.review_status) : undefined;
  const search = req.query.search ? String(req.query.search).toLowerCase() : undefined;

  const hist = analyticsStore.getHistory({
    limit: 500,
    emotion,
    inputType,
  });

  let events = hist.events;

  if (search) {
    events = events.filter((ev) => {
      const txt = (ev.text || '').toLowerCase();
      const em = (ev.emotion || '').toLowerCase();
      return txt.includes(search) || em.includes(search);
    });
  }

  if (reviewStatus && reviewStatus !== 'all') {
    events = events.filter((ev) => {
      if (reviewStatus === 'reviewed') return Boolean(ev.corrected_emotion);
      if (reviewStatus === 'unreviewed') return !ev.corrected_emotion;
      return true;
    });
  }

  const paginated = events.slice(offset, offset + limit);

  res.json({
    total: events.length,
    offset,
    limit,
    predictions: paginated,
  });
});

// Data Quality Profile
apiRouter.post(
  '/data-quality/profile',
  upload.single('file'),
  (req: Request, res: Response) => {
    let texts: string[] = [];

    if (req.file && req.file.buffer) {
      const { headers, records } = parseCsvBuffer(req.file.buffer);
      if (records.length > 0) {
        let textCol = String(req.body.text_column || '').trim();
        if (!textCol || !headers.includes(textCol)) {
          textCol = headers[0];
        }
        texts = records.map((r) => r[textCol]);
      }
    } else if (req.body && Array.isArray(req.body.texts)) {
      texts = req.body.texts.map((t: unknown) => String(t ?? ''));
    }

    const profile = emotionEngine.profileData(texts);
    res.json(profile);
  }
);

// Live Analytics Summary
apiRouter.get('/analytics/summary', (_req: Request, res: Response) => {
  res.json(analyticsStore.getSummary());
});

// Live Analytics Distribution
apiRouter.get('/analytics/distribution', (req: Request, res: Response) => {
  const source = req.query.source ? String(req.query.source) : 'all';
  res.json(analyticsStore.getDistribution(source));
});

// Live Analytics Timeline
apiRouter.get('/analytics/timeline', (req: Request, res: Response) => {
  const range = req.query.range ? String(req.query.range) : 'session';
  res.json(analyticsStore.getTimeline(range));
});

// Live Analytics Batches
apiRouter.get('/analytics/batches', (_req: Request, res: Response) => {
  res.json(analyticsStore.getBatches());
});

// History
apiRouter.get('/history', (req: Request, res: Response) => {
  const limit = req.query.limit ? Number(req.query.limit) : 100;
  const emotion = req.query.emotion ? String(req.query.emotion) : undefined;
  const inputType = req.query.input_type ? String(req.query.input_type) : undefined;
  res.json(analyticsStore.getHistory({ limit, emotion, inputType }));
});

// History Clear
apiRouter.post('/history/clear', (_req: Request, res: Response) => {
  res.json(analyticsStore.clear());
});

// Export CSV
apiRouter.get('/export/bulk/csv', (req: Request, res: Response) => {
  const batchId = req.query.batch_id ? String(req.query.batch_id) : undefined;
  const scope = req.query.scope ? String(req.query.scope) : 'all';
  const emotion = req.query.emotion ? String(req.query.emotion) : undefined;

  const batch = analyticsStore.getBatch(batchId);
  if (!batch) {
    res.status(404).json({ error: 'Batch not found or expired.' });
    return;
  }

  const csv = generateCsvExport(batch, scope, emotion);
  const filename = `affectsignal_${batch.batch_id}_${scope}.csv`;

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
});

// Export Filtered CSV
apiRouter.get('/export/bulk/filtered', (req: Request, res: Response) => {
  const batchId = req.query.batch_id ? String(req.query.batch_id) : undefined;
  const emotion = req.query.emotion ? String(req.query.emotion) : 'all';

  const batch = analyticsStore.getBatch(batchId);
  if (!batch) {
    res.status(404).json({ error: 'Batch not found or expired.' });
    return;
  }

  const csv = generateCsvExport(batch, 'filtered', emotion);
  const filename = `affectsignal_${batch.batch_id}_filtered_${emotion}.csv`;

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
});

// Export Failed CSV
apiRouter.get('/export/bulk/failed', (req: Request, res: Response) => {
  const batchId = req.query.batch_id ? String(req.query.batch_id) : undefined;

  const batch = analyticsStore.getBatch(batchId);
  if (!batch) {
    res.status(404).json({ error: 'Batch not found or expired.' });
    return;
  }

  const csv = generateCsvExport(batch, 'failed');
  const filename = `affectsignal_${batch.batch_id}_failed.csv`;

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
});

// Export PDF
apiRouter.get('/export/bulk/pdf', (req: Request, res: Response) => {
  const batchId = req.query.batch_id ? String(req.query.batch_id) : undefined;

  const batch = analyticsStore.getBatch(batchId);
  if (!batch) {
    res.status(404).json({ error: 'Batch not found or expired.' });
    return;
  }

  try {
    const pdfBuffer = generatePdfReport(batch);
    const filename = `affectsignal_${batch.batch_id}_summary.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate PDF report.' });
  }
});
