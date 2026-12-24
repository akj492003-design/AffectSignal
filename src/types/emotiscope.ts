export type EmotionLabel =
  | 'sadness'
  | 'joy'
  | 'love'
  | 'anger'
  | 'fear'
  | 'surprise';

export type PageRoute =
  | 'home'
  | 'dashboard'
  | 'analyze'
  | 'bulk'
  | 'analytics'
  | 'performance'
  | 'history'
  | 'about';

export type PredictionSourceFilter = 'all' | 'single' | 'bulk';
export type TimelineRangeFilter = 'session' | 'hour' | '24h' | '7d';

export interface HealthResponse {
  status: 'ok' | 'degraded';
  model_loaded: boolean;
  service: string;
}

export interface PredictResponse {
  prediction_id: string;
  timestamp: string;
  emotion: EmotionLabel | string;
  class_id: number;
  text: string;
  character_count: number;
  processing_time_ms: number;
  model: string;
  probabilities_available: boolean;
}

export interface BulkResultRow {
  row_index: number;
  text: string;
  emotion: EmotionLabel | string;
  processing_time_ms: number;
}

export interface BulkPredictResponse {
  batch_id: string;
  batch_label: string;
  total_rows: number;
  processed_count: number;
  skipped_empty_count: number;
  text_column?: string;
  total_processing_time_ms: number;
  average_processing_time_ms: number;
  batch_distribution: Record<string, number>;
  results: BulkResultRow[];
}

export interface AnalyticsSummary {
  scope: 'live_session';
  total_texts_analyzed: number;
  joy_detections: number;
  sadness_detections: number;
  most_frequent_emotion: string | null;
  dominant_emotion: string | null;
  most_frequent_count: number;
  emotion_diversity: number;
  total_emotion_classes: number;
  average_processing_time_ms: number;
  single_count: number;
  bulk_count: number;
  batch_count: number;
  emotion_counts: Record<string, number>;
  emotion_percentages: Record<string, number>;
  session_started_at: string;
  last_updated_at: string | null;
}

export interface DistributionItem {
  emotion: EmotionLabel;
  count: number;
  percentage: number;
}

export interface AnalyticsDistribution {
  scope: 'live_session';
  source: PredictionSourceFilter;
  total: number;
  dominant_emotion: string | null;
  distribution: DistributionItem[];
}

export interface TimelineBucket {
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
}

export interface AnalyticsTimeline {
  scope: 'live_session';
  range: TimelineRangeFilter;
  total_events: number;
  granularity: 'event' | 'second' | 'minute' | 'hour';
  timeline: TimelineBucket[];
}

export interface BatchSummary {
  batch_id: string;
  batch_number: number;
  label: string;
  timestamp: string;
  total_processed: number;
  skipped_empty_count: number;
  total_processing_time_ms: number;
  average_processing_time_ms: number;
  dominant_emotion: string | null;
  counts: Record<EmotionLabel, number>;
  percentages: Record<EmotionLabel, number>;
}

export interface BatchesResponse {
  scope: 'live_session';
  total_batches: number;
  batches: BatchSummary[];
  stores_files: boolean;
}

export interface HistoryEvent {
  id: string;
  timestamp: string;
  emotion: EmotionLabel | string;
  processing_time_ms: number;
  input_type: 'single' | 'bulk';
  text_length: number;
  batch_id?: string | null;
}

export interface HistoryResponse {
  scope: 'live_session';
  total_session_predictions: number;
  retained_events: number;
  filtered_count: number;
  events: HistoryEvent[];
  stores_raw_text: boolean;
}

export interface ClearHistoryResponse {
  cleared: boolean;
  cleared_count: number;
  cleared_batches: number;
  session_started_at: string;
}

export interface ModelInfo {
  loaded: boolean;
  error: string | null;
  selected_model: string;
  algorithm_family: string;
  vectorizer_type: string;
  vocabulary_size: number;
  num_classes: number;
  classes: string[];
  label_mapping: Array<{ id: number; label: string }>;
  feature_configuration: Record<string, string | number | boolean | number[] | null>;
  model_parameters: Record<string, string | number | boolean | null>;
  supports_calibrated_probabilities: boolean;
  calibration_note: string;
  max_text_length: number;
}

export interface ModelComparisonRow {
  model: string;
  accuracy: number;
  precision_macro?: number | null;
  recall_macro?: number | null;
  f1_macro?: number | null;
  f1_weighted?: number | null;
}

export interface PerClassMetricRow {
  emotion: string;
  precision: number;
  recall: number;
  f1_score: number;
  support?: number | null;
}

export interface ResearchSourceFileStatus {
  filename: string;
  role: string;
  status: 'loaded' | 'partial' | 'missing' | 'invalid';
  loaded: boolean;
  row_count: number;
  error?: string | null;
  missing_models?: string[];
  missing_classes?: string[];
  correct_records?: number;
  incorrect_records?: number;
  invalid_rows_skipped?: number;
  total_support?: number | null;
}

export interface ConfusionMatrixPayload {
  labels: string[];
  matrix: number[][];
  total_records?: number;
  correct_records?: number;
  incorrect_records?: number;
  invalid_rows_skipped?: number;
  accuracy?: number;
}

export interface ConfusionMatrixResponse extends Partial<ConfusionMatrixPayload> {
  available: boolean;
  scope: 'historical_research_evaluation';
  message?: string;
  source_status?: ResearchSourceFileStatus;
}

export interface ModelPerformanceResponse {
  available: boolean;
  scope: 'historical_research_evaluation';
  message?: string | null;
  source_directory?: string;
  source_files?: ResearchSourceFileStatus[];
  loaded_file_count?: number;
  total_expected_files?: number;
  sections_available?: {
    confusion_matrix: boolean;
    model_comparison: boolean;
    per_class_metrics: boolean;
    dataset_summary: boolean;
  };
  dataset_summary?: {
    name?: string;
    test_samples?: number;
    classes?: string[];
    best_model?: string;
    accuracy?: number;
    macro_f1?: number;
    weighted_f1?: number;
  };
  confusion_matrix?: ConfusionMatrixPayload | null;
  model_comparison?: ModelComparisonRow[];
  per_class_metrics?: PerClassMetricRow[];
}

export interface FeatureImportanceItem {
  rank: number;
  feature: string;
  coefficient: number;
}

export interface FeatureImportanceResponse {
  scope: 'trained_model_weights';
  model: string;
  emotion: EmotionLabel | string;
  class_id: number;
  limit: number;
  total_positive_features: number;
  total_features: number;
  features: FeatureImportanceItem[];
  note: string;
}

export interface DataQualityProfile {
  total_records: number;
  missing_count: number;
  duplicate_count: number;
  whitespace_count: number;
  average_text_length: number;
  min_text_length: number;
  max_text_length: number;
  valid_count: number;
  rejected_count: number;
  warnings: string[];
}

export interface FeatureContribution {
  feature: string;
  tfidf: number;
  coefficient: number;
  contribution: number;
}

export interface ExplanationResponse {
  predicted_emotion: string;
  class_id: number;
  contributions: FeatureContribution[];
  note: string;
}

export interface ReviewAssessmentResponse {
  predicted_emotion: string;
  class_id: number;
  highest_score: number;
  second_highest_score: number;
  margin: number;
  review_indicator: 'strong' | 'moderate' | 'review_suggested';
  competing_emotion: string;
}

export interface PredictionItem {
  id: string;
  timestamp: string;
  emotion: string;
  processing_time_ms: number;
  input_type: string;
  text_length: number;
  text?: string;
  batch_id?: string | null;
  review_status?: string;
  corrected_emotion?: string | null;
}

export interface PredictionExplorerResponse {
  total: number;
  offset: number;
  limit: number;
  predictions: PredictionItem[];
}

