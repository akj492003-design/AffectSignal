import type {
  AnalyticsDistribution,
  AnalyticsSummary,
  AnalyticsTimeline,
  BatchesResponse,
  BulkPredictResponse,
  ClearHistoryResponse,
  ConfusionMatrixResponse,
  DataQualityProfile,
  ExplanationResponse,
  FeatureImportanceResponse,
  HealthResponse,
  HistoryResponse,
  ModelInfo,
  ModelPerformanceResponse,
  PredictResponse,
  PredictionExplorerResponse,
  PredictionSourceFilter,
  ReviewAssessmentResponse,
  TimelineRangeFilter,
} from '../types/emotiscope';

function resolveApiBase(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');
  if (!configured || configured === '/api') {
    return '/api';
  }

  // Always prefer the same-origin /api proxy unless explicitly pointing at a
  // reachable non-loopback endpoint or running Vite standalone on port 5173.
  if (typeof window !== 'undefined') {
    const pageHost = window.location.hostname;
    const isPageLocal = pageHost === 'localhost' || pageHost === '127.0.0.1';
    const isConfiguredLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(
      configured
    );

    if (isConfiguredLocal && (!isPageLocal || window.location.port !== '5173')) {
      return '/api';
    }
  }

  return configured;
}

const API_BASE = resolveApiBase();

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(init?.body && !(init.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...(init?.headers || {}),
    },
  });

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${response.status}.`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export const emotiscopeApi = {
  getHealth(): Promise<HealthResponse> {
    return requestJson<HealthResponse>('/health');
  },

  getModelInfo(): Promise<ModelInfo> {
    return requestJson<ModelInfo>('/model/info');
  },

  getModelPerformance(): Promise<ModelPerformanceResponse> {
    return requestJson<ModelPerformanceResponse>('/model/performance');
  },

  getConfusionMatrix(): Promise<ConfusionMatrixResponse> {
    return requestJson<ConfusionMatrixResponse>('/model/confusion-matrix');
  },

  getFeatureImportance(emotion: string, limit = 10): Promise<FeatureImportanceResponse> {
    const search = new URLSearchParams({ emotion, limit: String(limit) });
    return requestJson<FeatureImportanceResponse>(`/model/feature-importance?${search.toString()}`);
  },

  predictText(text: string): Promise<PredictResponse> {
    return requestJson<PredictResponse>('/predict', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  },

  predictBulkCsv(file: File, textColumn: string): Promise<BulkPredictResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('text_column', textColumn);
    return requestJson<BulkPredictResponse>('/predict/bulk', {
      method: 'POST',
      body: formData,
    });
  },

  predictBulkTexts(texts: string[], batchLabel?: string): Promise<BulkPredictResponse> {
    return requestJson<BulkPredictResponse>('/predict/bulk', {
      method: 'POST',
      body: JSON.stringify({ texts, ...(batchLabel ? { batch_label: batchLabel } : {}) }),
    });
  },

  getAnalyticsSummary(): Promise<AnalyticsSummary> {
    return requestJson<AnalyticsSummary>('/analytics/summary');
  },

  getAnalyticsDistribution(
    source: PredictionSourceFilter = 'all'
  ): Promise<AnalyticsDistribution> {
    return requestJson<AnalyticsDistribution>(
      `/analytics/distribution?source=${encodeURIComponent(source)}`
    );
  },

  getAnalyticsTimeline(range: TimelineRangeFilter = 'session'): Promise<AnalyticsTimeline> {
    return requestJson<AnalyticsTimeline>(
      `/analytics/timeline?range=${encodeURIComponent(range)}`
    );
  },

  getAnalyticsBatches(): Promise<BatchesResponse> {
    return requestJson<BatchesResponse>('/analytics/batches');
  },

  getHistory(params?: {
    limit?: number;
    emotion?: string;
    inputType?: string;
  }): Promise<HistoryResponse> {
    const search = new URLSearchParams();
    if (params?.limit) search.set('limit', String(params.limit));
    if (params?.emotion && params.emotion !== 'all') search.set('emotion', params.emotion);
    if (params?.inputType && params.inputType !== 'all') search.set('input_type', params.inputType);
    const qs = search.toString();
    return requestJson<HistoryResponse>(`/history${qs ? `?${qs}` : ''}`);
  },

  clearHistory(): Promise<ClearHistoryResponse> {
    return requestJson<ClearHistoryResponse>('/history/clear', {
      method: 'POST',
    });
  },

  getDataQualityProfile(file?: File, textColumn?: string, texts?: string[]): Promise<DataQualityProfile> {
    if (file) {
      const formData = new FormData();
      formData.append('file', file);
      if (textColumn) formData.append('text_column', textColumn);
      return requestJson<DataQualityProfile>('/data-quality/profile', {
        method: 'POST',
        body: formData,
      });
    }
    return requestJson<DataQualityProfile>('/data-quality/profile', {
      method: 'POST',
      body: JSON.stringify({ texts: texts || [] }),
    });
  },

  getExplanation(text: string): Promise<ExplanationResponse> {
    return requestJson<ExplanationResponse>('/predict/explain', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  },

  assessReview(text: string): Promise<ReviewAssessmentResponse> {
    return requestJson<ReviewAssessmentResponse>('/review/assess', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  },

  correctReview(predictionId: string, correctedEmotion: string): Promise<{ success: boolean; prediction_id: string; corrected_emotion: string }> {
    return requestJson('/review/correct', {
      method: 'POST',
      body: JSON.stringify({ prediction_id: predictionId, corrected_emotion: correctedEmotion }),
    });
  },

  getPredictions(params?: {
    limit?: number;
    offset?: number;
    emotion?: string;
    inputType?: string;
    reviewStatus?: string;
    search?: string;
  }): Promise<PredictionExplorerResponse> {
    const search = new URLSearchParams();
    if (params?.limit) search.set('limit', String(params.limit));
    if (params?.offset) search.set('offset', String(params.offset));
    if (params?.emotion && params.emotion !== 'all') search.set('emotion', params.emotion);
    if (params?.inputType && params.inputType !== 'all') search.set('input_type', params.inputType);
    if (params?.reviewStatus && params.reviewStatus !== 'all') search.set('review_status', params.reviewStatus);
    if (params?.search) search.set('search', params.search);
    const qs = search.toString();
    return requestJson<PredictionExplorerResponse>(`/predictions${qs ? `?${qs}` : ''}`);
  },

  getExportUrl(type: 'csv' | 'filtered' | 'failed' | 'pdf', batchId?: string, emotion?: string, scope?: string): string {
    const search = new URLSearchParams();
    if (batchId) search.set('batch_id', batchId);
    if (emotion && emotion !== 'all') search.set('emotion', emotion);
    if (scope) search.set('scope', scope);
    const qs = search.toString();
    const endpoint = type === 'pdf' ? '/export/bulk/pdf' : type === 'filtered' ? '/export/bulk/filtered' : type === 'failed' ? '/export/bulk/failed' : '/export/bulk/csv';
    return `${API_BASE}${endpoint}${qs ? `?${qs}` : ''}`;
  },
};

export { ApiError };

