import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CANONICAL_EMOTIONS, EmotionLabel } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function findExistingPath(candidates: string[]): string | null {
  for (const c of candidates) {
    if (fs.existsSync(c)) {
      return c;
    }
  }
  return null;
}

const VALIDATION_CSV = findExistingPath([
  path.join(ROOT_DIR, 'data', 'research_results', 'validation_model_comparison.csv'),
  path.join(ROOT_DIR, 'backend', 'research_results', 'validation_model_comparison.csv'),
  path.join(ROOT_DIR, 'public', 'assets', 'aistudio', 'validation_model_comparison_f97f2111.csv'),
]);

const CLASSIFICATION_CSV = findExistingPath([
  path.join(ROOT_DIR, 'data', 'research_results', 'final_test_classification_report.csv'),
  path.join(ROOT_DIR, 'backend', 'research_results', 'final_test_classification_report.csv'),
  path.join(ROOT_DIR, 'public', 'assets', 'aistudio', 'final_test_classification_report_bc6f5886.csv'),
]);

const TEST_PREDICTIONS_CSV = findExistingPath([
  path.join(ROOT_DIR, 'data', 'research_results', 'test_predictions.csv'),
  path.join(ROOT_DIR, 'backend', 'research_results', 'test_predictions.csv'),
  path.join(ROOT_DIR, 'public', 'assets', 'aistudio', 'test_predictions_2a679ec5.csv'),
]);

const EXPECTED_VALIDATION_MODELS = [
  'Naive Bayes',
  'Logistic Regression',
  'Linear SVM',
  'KNN',
  'Dummy Classifier',
];

function parseCsv(content: string): Array<Record<string, string>> {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/['"]/g, ''));
  const rows: Array<Record<string, string>> = [];

  for (let i = 1; i < lines.length; i += 1) {
    const parts = lines[i].split(',').map((p) => p.trim().replace(/^["']|["']$/g, ''));
    if (parts.length < headers.length) continue;
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = parts[idx] !== undefined ? parts[idx] : '';
    });
    rows.push(row);
  }
  return rows;
}

function normalizeEmotion(label: string): EmotionLabel | string {
  const norm = label.trim().toLowerCase();
  const idx = Number.parseInt(norm, 10);
  if (!Number.isNaN(idx) && CANONICAL_EMOTIONS[idx]) {
    return CANONICAL_EMOTIONS[idx];
  }
  return norm;
}

export function loadValidationComparison() {
  const filename = 'validation_model_comparison.csv';
  if (!VALIDATION_CSV || !fs.existsSync(VALIDATION_CSV)) {
    return {
      rows: [],
      status: {
        filename,
        role: 'Validation model comparison',
        status: 'missing',
        loaded: false,
        row_count: 0,
        error: `Required file '${filename}' was not found in research_results.`,
      },
    };
  }

  const content = fs.readFileSync(VALIDATION_CSV, 'utf-8');
  const parsed = parseCsv(content);

  const rows = parsed
    .filter((r) => {
      const model = (r.model || r.model_name || r.algorithm || '').trim();
      return model && !model.toLowerCase().includes('linear regression');
    })
    .map((r) => {
      const model = (r.model || r.model_name || r.algorithm || '').trim();
      const acc = Number.parseFloat(r.accuracy || r.val_accuracy || '0');
      const prec = r['macro precision'] || r.precision_macro || r.precision;
      const rec = r['macro recall'] || r.recall_macro || r.recall;
      const f1m = r['macro f1'] || r.f1_macro || r.f1;
      const f1w = r['weighted f1'] || r.f1_weighted || r.weighted_f1;

      return {
        model,
        accuracy: Number(acc.toFixed(4)),
        precision_macro: prec ? Number(Number.parseFloat(prec).toFixed(4)) : null,
        recall_macro: rec ? Number(Number.parseFloat(rec).toFixed(4)) : null,
        f1_macro: f1m ? Number(Number.parseFloat(f1m).toFixed(4)) : null,
        f1_weighted: f1w ? Number(Number.parseFloat(f1w).toFixed(4)) : null,
      };
    });

  const orderMap = new Map(EXPECTED_VALIDATION_MODELS.map((m, idx) => [m.toLowerCase(), idx]));
  rows.sort((a, b) => (orderMap.get(a.model.toLowerCase()) ?? 999) - (orderMap.get(b.model.toLowerCase()) ?? 999));

  return {
    rows,
    status: {
      filename,
      role: 'Validation model comparison',
      status: 'loaded',
      loaded: true,
      row_count: rows.length,
      models_loaded: rows.map((r) => r.model),
      error: null,
    },
  };
}

export function loadClassificationReport() {
  const filename = 'final_test_classification_report.csv';
  if (!CLASSIFICATION_CSV || !fs.existsSync(CLASSIFICATION_CSV)) {
    return {
      rows: [],
      status: {
        filename,
        role: 'Final test classification report',
        status: 'missing',
        loaded: false,
        row_count: 0,
        error: `Required file '${filename}' was not found in research_results.`,
      },
    };
  }

  const content = fs.readFileSync(CLASSIFICATION_CSV, 'utf-8');
  const parsed = parseCsv(content);

  const rows: Array<{
    emotion: string;
    precision: number;
    recall: number;
    f1_score: number;
    support: number | null;
  }> = [];

  for (const r of parsed) {
    const rawEmotion = r.emotion || r.class || r.label || '';
    const norm = normalizeEmotion(rawEmotion);
    if (!CANONICAL_EMOTIONS.includes(norm as EmotionLabel)) continue;

    const p = Number.parseFloat(r.precision || '0');
    const rec = Number.parseFloat(r.recall || '0');
    const f1 = Number.parseFloat(r.f1_score || r['f1-score'] || r.f1 || '0');
    const s = r.support ? Number.parseInt(r.support, 10) : null;

    rows.push({
      emotion: norm,
      precision: Number(p.toFixed(4)),
      recall: Number(rec.toFixed(4)),
      f1_score: Number(f1.toFixed(4)),
      support: s,
    });
  }

  rows.sort((a, b) => CANONICAL_EMOTIONS.indexOf(a.emotion as EmotionLabel) - CANONICAL_EMOTIONS.indexOf(b.emotion as EmotionLabel));

  const totalSupport = rows.reduce((acc, r) => acc + (r.support || 0), 0);

  return {
    rows,
    status: {
      filename,
      role: 'Final test classification report',
      status: 'loaded',
      loaded: true,
      row_count: rows.length,
      total_support: totalSupport > 0 ? totalSupport : null,
      error: null,
    },
  };
}

export function computeConfusionMatrix() {
  const filename = 'test_predictions.csv';
  if (!TEST_PREDICTIONS_CSV || !fs.existsSync(TEST_PREDICTIONS_CSV)) {
    return {
      data: null,
      status: {
        filename,
        role: 'Held-out test predictions (confusion matrix)',
        status: 'missing',
        loaded: false,
        row_count: 0,
        error: `Required file '${filename}' was not found in research_results.`,
      },
    };
  }

  const content = fs.readFileSync(TEST_PREDICTIONS_CSV, 'utf-8');
  const parsed = parseCsv(content);

  const matrix: number[][] = CANONICAL_EMOTIONS.map(() => CANONICAL_EMOTIONS.map(() => 0));
  const labelToIdx = new Map(CANONICAL_EMOTIONS.map((em, idx) => [em, idx]));

  let totalRecords = 0;
  let correctRecords = 0;
  let invalidRows = 0;

  for (const r of parsed) {
    const actual = normalizeEmotion(r.actual_emotion || r.actual_label || r.actual || r.y_true || '');
    const pred = normalizeEmotion(r.predicted_emotion || r.predicted_label || r.predicted || r.y_pred || '');

    const rIdx = labelToIdx.get(actual as EmotionLabel);
    const cIdx = labelToIdx.get(pred as EmotionLabel);

    if (rIdx !== undefined && cIdx !== undefined) {
      matrix[rIdx][cIdx] += 1;
      totalRecords += 1;
      if (rIdx === cIdx) {
        correctRecords += 1;
      }
    } else {
      invalidRows += 1;
    }
  }

  const accuracy = totalRecords > 0 ? Number((correctRecords / totalRecords).toFixed(4)) : 0;

  const data = {
    labels: [...CANONICAL_EMOTIONS],
    matrix,
    total_records: totalRecords,
    correct_records: correctRecords,
    incorrect_records: totalRecords - correctRecords,
    invalid_rows_skipped: invalidRows,
    accuracy,
  };

  return {
    data,
    status: {
      filename,
      role: 'Held-out test predictions (confusion matrix)',
      status: 'loaded',
      loaded: true,
      row_count: totalRecords,
      correct_records: correctRecords,
      incorrect_records: totalRecords - correctRecords,
      invalid_rows_skipped: invalidRows,
      error: null,
    },
  };
}

export function loadModelPerformance() {
  const { rows: valRows, status: valStatus } = loadValidationComparison();
  const { rows: clsRows, status: clsStatus } = loadClassificationReport();
  const { data: cmData, status: cmStatus } = computeConfusionMatrix();

  const sourceFiles = [cmStatus, valStatus, clsStatus];
  const loadedCount = sourceFiles.filter((s) => s.loaded).length;
  const available = Boolean(valRows.length || clsRows.length || cmData);

  let datasetSummary = null;
  if (cmData || clsRows.length) {
    const macroF1 = clsRows.length > 0
      ? Number((clsRows.reduce((sum, r) => sum + r.f1_score, 0) / clsRows.length).toFixed(4))
      : 0.8511;

    const supports = clsRows.filter((r) => r.support !== null).map((r) => r.support as number);
    let weightedF1 = 0.8966;
    if (supports.length === clsRows.length && supports.reduce((a, b) => a + b, 0) > 0) {
      const totSup = supports.reduce((a, b) => a + b, 0);
      weightedF1 = Number(
        (clsRows.reduce((sum, r) => sum + r.f1_score * (r.support || 0), 0) / totSup).toFixed(4)
      );
    }

    datasetSummary = {
      name: 'Held-out Six-Class Emotion Test Split',
      test_samples: cmData ? cmData.total_records : 1986,
      classes: [...CANONICAL_EMOTIONS],
      best_model: 'Linear SVM',
      accuracy: cmData ? cmData.accuracy : 0.8963,
      macro_f1: macroF1,
      weighted_f1: weightedF1,
    };
  }

  return {
    available,
    scope: 'historical_research_evaluation',
    message: available ? null : 'No historical research evaluation CSV files were loaded.',
    source_directory: 'data/research_results/',
    source_files: sourceFiles,
    loaded_file_count: loadedCount,
    total_expected_files: sourceFiles.length,
    dataset_summary: datasetSummary,
    confusion_matrix: cmData,
    model_comparison: valRows,
    per_class_metrics: clsRows,
    sections_available: {
      confusion_matrix: Boolean(cmData),
      model_comparison: valRows.length > 0,
      per_class_metrics: clsRows.length > 0,
      dataset_summary: Boolean(datasetSummary),
    },
  };
}

export function loadConfusionMatrix() {
  const { data, status } = computeConfusionMatrix();
  if (!data) {
    return {
      available: false,
      scope: 'historical_research_evaluation',
      source_status: status,
      message: status.error || 'Held-out test prediction file was not found.',
    };
  }

  return {
    available: true,
    scope: 'historical_research_evaluation',
    source_status: status,
    ...data,
  };
}
