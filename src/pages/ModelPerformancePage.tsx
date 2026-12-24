import { AlertTriangle, CheckCircle2, FileJson, RefreshCw, XCircle } from 'lucide-react';
import { ConfusionMatrix } from '../components/charts/ConfusionMatrix';
import { FeatureImportanceChart } from '../components/charts/FeatureImportanceChart';
import {
  ModelComparisonChart,
  PerClassMetricsChart,
} from '../components/charts/ResearchCharts';
import { BlueprintCard } from '../components/motion/BlueprintCard';
import { formatEmotionLabel } from '../constants/emotions';
import type {
  ConfusionMatrixResponse,
  ModelInfo,
  ModelPerformanceResponse,
} from '../types/emotiscope';

interface ModelPerformancePageProps {
  performance: ModelPerformanceResponse | null;
  confusionMatrix: ConfusionMatrixResponse | null;
  modelInfo: ModelInfo | null;
  onRefresh: () => void;
}

export function ModelPerformancePage({
  performance,
  confusionMatrix,
  modelInfo,
  onRefresh,
}: ModelPerformancePageProps) {
  const formatScore = (val: number | null | undefined) => {
    if (val === null || val === undefined) return '—';
    return `${(val * (val <= 1 ? 100 : 1)).toFixed(2)}%`;
  };

  const hasModelComparison = Boolean(
    performance?.available &&
      performance.model_comparison &&
      performance.model_comparison.length > 0
  );
  const hasPerClass = Boolean(
    performance?.available &&
      performance.per_class_metrics &&
      performance.per_class_metrics.length > 0
  );
  const hasCm = Boolean(
    confusionMatrix?.available && confusionMatrix.labels && confusionMatrix.matrix
  );
  const sourceFiles = performance?.source_files ?? [];
  const loadedCount = performance?.loaded_file_count ?? 0;
  const totalExpected = performance?.total_expected_files ?? 3;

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
              AffectSignal · Historical Research Evaluation &amp; Model Interpretability
            </p>
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Model Performance
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#A6A6B0]">
            Read-only research evaluation artifacts loaded from{' '}
            <span className="font-mono text-white/90">
              {performance?.source_directory ?? 'backend/research_results/'}
            </span>
            , kept strictly separate from live session predictions.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-2 rounded-lg border border-white/[0.12] px-4 py-2 text-xs font-medium text-white transition-colors hover:border-[#89F336]/50 hover:text-[#89F336]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reload Reports
        </button>
      </div>

      {/* Research Data-Source Status Indicator */}
      {sourceFiles.length > 0 && (
        <BlueprintCard className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                Research Data Sources
              </h2>
              <p className="text-xs text-[#8E8E98]">
                Validation status for historical evaluation files in{' '}
                <span className="font-mono text-[#A6A6B0]">backend/research_results/</span>
              </p>
            </div>
            <span
              className={`font-mono text-xs tabular-nums ${
                loadedCount === totalExpected ? 'text-[#89F336]' : 'text-[#F0C75E]'
              }`}
            >
              {loadedCount} / {totalExpected} files loaded
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {sourceFiles.map((src) => {
              const isOk = src.status === 'loaded';
              const isPartial = src.status === 'partial';
              const Icon = isOk ? CheckCircle2 : isPartial ? AlertTriangle : XCircle;
              const accent = isOk
                ? '#89F336'
                : isPartial
                  ? '#F0C75E'
                  : '#E86F51';

              return (
                <div
                  key={src.filename}
                  className="rounded-lg border border-white/[0.07] bg-[#0B0B0C] p-3.5 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="truncate font-mono text-xs font-medium text-white">
                      {src.filename}
                    </span>
                    <Icon className="h-4 w-4 shrink-0" style={{ color: accent }} />
                  </div>
                  <p className="text-[11px] text-[#8E8E98]">{src.role}</p>
                  <div className="flex items-center justify-between pt-1 font-mono text-[11px] tabular-nums">
                    <span style={{ color: accent }} className="uppercase tracking-wider">
                      {src.status}
                    </span>
                    <span className="text-[#7E7E88]">
                      {src.loaded ? `${src.row_count.toLocaleString()} rows` : 'Unavailable'}
                    </span>
                  </div>
                  {src.error && (
                    <p className="pt-1 text-[11px] leading-snug text-[#F4B5A4]">{src.error}</p>
                  )}
                </div>
              );
            })}
          </div>
        </BlueprintCard>
      )}

      {/* Active loaded model metadata */}
      {modelInfo && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <BlueprintCard className="p-5">
            <p className="text-xs text-[#8E8E98]">Selected Classifier</p>
            <p className="mt-2 font-display text-xl font-semibold text-[#89F336]">
              {modelInfo.selected_model}
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#6E6E78]">Pre-trained artifact</p>
          </BlueprintCard>
          <BlueprintCard className="p-5">
            <p className="text-xs text-[#8E8E98]">Vectorizer Vocabulary</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
              {modelInfo.vocabulary_size.toLocaleString()}
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#6E6E78]">TF-IDF features</p>
          </BlueprintCard>
          <BlueprintCard className="p-5">
            <p className="text-xs text-[#8E8E98]">Target Classes</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
              {modelInfo.num_classes}
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#6E6E78]">One-vs-rest LinearSVC</p>
          </BlueprintCard>
          <BlueprintCard className="p-5">
            <p className="text-xs text-[#8E8E98]">Calibrated Probabilities</p>
            <p className="mt-2 font-display text-xl font-semibold text-white">
              {modelInfo.supports_calibrated_probabilities ? 'Supported' : 'Not Output'}
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#6E6E78]">Hinge-loss margin model</p>
          </BlueprintCard>
        </div>
      )}

      {/* Summary KPI panels from verified historical research CSVs */}
      {performance?.dataset_summary && (
        <div className="space-y-2">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7E7E88]">
            Historical Held-Out Test Summary · {performance.dataset_summary.name}
          </p>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <BlueprintCard highlight className="p-5">
              <p className="text-xs text-[#8E8E98]">Test Accuracy</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-[#89F336] tabular-nums">
                {formatScore(performance.dataset_summary.accuracy)}
              </p>
            </BlueprintCard>
            <BlueprintCard className="p-5">
              <p className="text-xs text-[#8E8E98]">Macro F1</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
                {formatScore(performance.dataset_summary.macro_f1)}
              </p>
            </BlueprintCard>
            <BlueprintCard className="p-5">
              <p className="text-xs text-[#8E8E98]">Weighted F1</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
                {formatScore(performance.dataset_summary.weighted_f1)}
              </p>
            </BlueprintCard>
            <BlueprintCard className="p-5">
              <p className="text-xs text-[#8E8E98]">Test Samples</p>
              <p className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
                {performance.dataset_summary.test_samples?.toLocaleString() ?? '—'}
              </p>
            </BlueprintCard>
          </div>
        </div>
      )}

      {/* Chart 5 — Six-Class Confusion Matrix */}
      <BlueprintCard className="p-6">
        <div className="mb-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7E7E88]">
            Historical Research Evaluation · test_predictions.csv
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold text-white">
            Confusion Matrix (Six Classes)
          </h2>
          <p className="mt-1 text-xs text-[#8E8E98]">
            Computed from all saved held-out test prediction records — actual versus predicted
            emotions
          </p>
        </div>

        {hasCm && confusionMatrix?.labels && confusionMatrix.matrix ? (
          <ConfusionMatrix
            labels={confusionMatrix.labels}
            matrix={confusionMatrix.matrix}
            totalRecords={confusionMatrix.total_records}
            correctRecords={confusionMatrix.correct_records}
            incorrectRecords={confusionMatrix.incorrect_records}
            accuracy={confusionMatrix.accuracy}
          />
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.12] bg-[#0D0D0F] px-6 py-10 text-center">
            <FileJson className="h-6 w-6 text-[#89F336]" />
            <p className="mt-3 text-sm font-medium text-white">
              Held-out test predictions unavailable
            </p>
            <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-[#8E8E98]">
              {confusionMatrix?.message ||
                'Add complete test_predictions.csv to backend/research_results/ to render the verified confusion matrix.'}
            </p>
          </div>
        )}
      </BlueprintCard>

      {/* Chart 6 (Model Comparison) & Chart 7 (Per-Class Precision/Recall/F1) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <BlueprintCard className="p-6">
          <div className="mb-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7E7E88]">
              Validation Results · validation_model_comparison.csv
            </p>
            <h2 className="mt-1 font-display text-lg font-semibold text-white">
              Classical ML Model Comparison
            </h2>
            <p className="mt-1 text-xs text-[#8E8E98]">
              Naive Bayes, Logistic Regression, Linear SVM, KNN &amp; Dummy Classifier
            </p>
          </div>

          {hasModelComparison && performance?.model_comparison ? (
            <ModelComparisonChart data={performance.model_comparison} />
          ) : (
            <div className="flex h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.12] bg-[#0D0D0F] px-6 text-center">
              <p className="text-sm font-medium text-white">
                Validation comparison CSV unavailable
              </p>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#8E8E98]">
                Supply <span className="font-mono text-white/80">validation_model_comparison.csv</span>{' '}
                in <span className="font-mono text-white/80">backend/research_results/</span> to
                compare the five classical classifiers.
              </p>
            </div>
          )}
        </BlueprintCard>

        <BlueprintCard className="p-6">
          <div className="mb-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7E7E88]">
              Final Test Report · final_test_classification_report.csv
            </p>
            <h2 className="mt-1 font-display text-lg font-semibold text-white">
              Emotion-Wise Precision, Recall &amp; F1
            </h2>
            <p className="mt-1 text-xs text-[#8E8E98]">
              Per-class held-out test metrics scaled 0 to 1
            </p>
          </div>

          {hasPerClass && performance?.per_class_metrics ? (
            <PerClassMetricsChart data={performance.per_class_metrics} />
          ) : (
            <div className="flex h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.12] bg-[#0D0D0F] px-6 text-center">
              <p className="text-sm font-medium text-white">
                Test classification report unavailable
              </p>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#8E8E98]">
                Supply{' '}
                <span className="font-mono text-white/80">
                  final_test_classification_report.csv
                </span>{' '}
                in <span className="font-mono text-white/80">backend/research_results/</span> to
                render per-emotion precision, recall, and F1 scores.
              </p>
            </div>
          )}
        </BlueprintCard>
      </div>

      {/* Classification Report Table */}
      {hasPerClass && performance?.per_class_metrics && (
        <BlueprintCard className="p-6">
          <h3 className="mb-4 font-display text-lg font-semibold text-white">
            Classification Report Table
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-white/[0.08]">
                <tr>
                  <th className="py-2.5 pr-4 font-mono text-[11px] font-medium text-[#7E7E88]">
                    Emotion
                  </th>
                  <th className="px-4 py-2.5 text-right font-mono text-[11px] font-medium text-[#7E7E88]">
                    Precision
                  </th>
                  <th className="px-4 py-2.5 text-right font-mono text-[11px] font-medium text-[#7E7E88]">
                    Recall
                  </th>
                  <th className="px-4 py-2.5 text-right font-mono text-[11px] font-medium text-[#7E7E88]">
                    F1 Score
                  </th>
                  <th className="py-2.5 pl-4 text-right font-mono text-[11px] font-medium text-[#7E7E88]">
                    Support
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {performance.per_class_metrics.map((row) => (
                  <tr key={row.emotion}>
                    <td className="py-3 pr-4 font-medium text-white">
                      {formatEmotionLabel(row.emotion)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#D4D4DC] tabular-nums">
                      {formatScore(row.precision)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#D4D4DC] tabular-nums">
                      {formatScore(row.recall)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#89F336] tabular-nums">
                      {formatScore(row.f1_score)}
                    </td>
                    <td className="py-3 pl-4 text-right font-mono text-xs text-[#8E8E98] tabular-nums">
                      {row.support?.toLocaleString() ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </BlueprintCard>
      )}

      {/* Chart 8 — Linear SVM Feature Importance (LIVE from loaded joblib!) */}
      <BlueprintCard highlight className="space-y-4 p-6">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#89F336]">
            Model Interpretability · Live From Trained Artifact
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold text-white">
            Linear SVM Feature Importance
          </h2>
          <p className="mt-1 text-xs text-[#8E8E98]">
            Top 10 positively weighted TF-IDF features for the selected emotion hyperplane
          </p>
        </div>
        <FeatureImportanceChart />
      </BlueprintCard>
    </div>
  );
}
