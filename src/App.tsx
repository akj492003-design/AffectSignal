import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AppShell } from './components/layout/AppShell';
import { AboutPage } from './pages/AboutPage';
import { AnalyzePage } from './pages/AnalyzePage';
import { BulkCsvPage } from './pages/BulkCsvPage';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { ModelPerformancePage } from './pages/ModelPerformancePage';
import { emotiscopeApi } from './services/api';
import type {
  AnalyticsDistribution,
  AnalyticsSummary,
  AnalyticsTimeline,
  BatchSummary,
  ConfusionMatrixResponse,
  HistoryResponse,
  ModelInfo,
  ModelPerformanceResponse,
  PageRoute,
  PredictionSourceFilter,
  TimelineRangeFilter,
} from './types/emotiscope';

const DAY_MS = 24 * 60 * 60 * 1000;

export default function App() {
  const [activePage, setActivePage] = useState<PageRoute>('home');
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [distribution, setDistribution] = useState<AnalyticsDistribution | null>(null);
  const [filteredDistribution, setFilteredDistribution] =
    useState<AnalyticsDistribution | null>(null);
  const [sourceFilter, setSourceFilter] = useState<PredictionSourceFilter>('all');
  const [sourceLoading, setSourceLoading] = useState(false);

  const [timeline, setTimeline] = useState<AnalyticsTimeline | null>(null);
  const [timelineRange, setTimelineRange] = useState<TimelineRangeFilter>('session');
  const [batches, setBatches] = useState<BatchSummary[]>([]);
  const [history, setHistory] = useState<HistoryResponse | null>(null);

  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [performance, setPerformance] = useState<ModelPerformanceResponse | null>(null);
  const [confusionMatrix, setConfusionMatrix] = useState<ConfusionMatrixResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async () => {
    try {
      const [sum, dist, filteredDist, tl, batchRes, hist] = await Promise.all([
        emotiscopeApi.getAnalyticsSummary(),
        emotiscopeApi.getAnalyticsDistribution('all'),
        emotiscopeApi.getAnalyticsDistribution(sourceFilter),
        emotiscopeApi.getAnalyticsTimeline(timelineRange),
        emotiscopeApi.getAnalyticsBatches(),
        emotiscopeApi.getHistory({ limit: 150 }),
      ]);
      setSummary(sum);
      setDistribution(dist);
      setFilteredDistribution(filteredDist);
      setTimeline(tl);
      setBatches(batchRes.batches);
      setHistory(hist);
    } catch {
      // Backend may be warming up; keep existing UI state cleanly
    } finally {
      setLoading(false);
    }
  }, [sourceFilter, timelineRange]);

  const fetchModelMetadata = useCallback(async () => {
    try {
      const [info, perf, cm] = await Promise.all([
        emotiscopeApi.getModelInfo(),
        emotiscopeApi.getModelPerformance(),
        emotiscopeApi.getConfusionMatrix(),
      ]);
      setModelInfo(info);
      setPerformance(perf);
      setConfusionMatrix(cm);
    } catch {
      // Non-fatal metadata fetch failure
    }
  }, []);

  const fetchResearchReports = useCallback(async () => {
    try {
      const [perf, cm] = await Promise.all([
        emotiscopeApi.getModelPerformance(),
        emotiscopeApi.getConfusionMatrix(),
      ]);
      setPerformance(perf);
      setConfusionMatrix(cm);
    } catch {
      // Ignore transient error
    }
  }, []);

  useEffect(() => {
    void fetchAnalytics();
    void fetchModelMetadata();
  }, [fetchAnalytics, fetchModelMetadata]);

  // Only reveal the "Last 7 days" timeline filter if retained data actually spans > 24 hours
  const has7dData = useMemo(() => {
    const events = history?.events ?? [];
    if (events.length < 2) return false;
    const timestamps = events
      .map((ev) => Date.parse(ev.timestamp))
      .filter((ts) => !Number.isNaN(ts));
    if (timestamps.length < 2) return false;
    const span = Math.max(...timestamps) - Math.min(...timestamps);
    return span >= DAY_MS;
  }, [history]);

  // Lightweight polling while tab is visible so live inline charts stay in sync
  useEffect(() => {
    if (
      activePage !== 'home' &&
      activePage !== 'dashboard' &&
      activePage !== 'analyze' &&
      activePage !== 'bulk'
    ) {
      return;
    }
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchAnalytics();
      }
    }, 15000);
    return () => window.clearInterval(interval);
  }, [activePage, fetchAnalytics]);

  const handleSourceFilterChange = useCallback(async (next: PredictionSourceFilter) => {
    setSourceFilter(next);
    setSourceLoading(true);
    try {
      const res = await emotiscopeApi.getAnalyticsDistribution(next);
      setFilteredDistribution(res);
    } catch {
      // Keep previous filtered distribution on transient error
    } finally {
      setSourceLoading(false);
    }
  }, []);

  const handleTimelineRangeChange = useCallback(async (next: TimelineRangeFilter) => {
    setTimelineRange(next);
    try {
      const res = await emotiscopeApi.getAnalyticsTimeline(next);
      setTimeline(res);
    } catch {
      // Keep previous timeline on transient error
    }
  }, []);

  const handlePredictionComplete = useCallback(async () => {
    await fetchAnalytics();
  }, [fetchAnalytics]);

  const renderPage = () => {
    switch (activePage) {
      case 'home':
        return (
          <HomePage
            summary={summary}
            maxTextLength={modelInfo?.max_text_length ?? 5000}
            modelName={modelInfo?.selected_model ?? 'Linear SVM'}
            onNavigate={setActivePage}
            onPredictionComplete={handlePredictionComplete}
          />
        );
      case 'dashboard':
        return (
          <DashboardPage
            summary={summary}
            distribution={distribution}
            filteredDistribution={filteredDistribution}
            sourceFilter={sourceFilter}
            onSourceFilterChange={(next) => void handleSourceFilterChange(next)}
            sourceLoading={sourceLoading}
            loading={loading}
            recentEvents={history?.events ?? []}
            onNavigate={setActivePage}
          />
        );
      case 'analyze':
      case 'analytics':
        return (
          <AnalyzePage
            maxTextLength={modelInfo?.max_text_length ?? 5000}
            summary={summary}
            distribution={distribution}
            timeline={timeline}
            timelineRange={timelineRange}
            onTimelineRangeChange={(next) => void handleTimelineRangeChange(next)}
            recentEvents={history?.events ?? []}
            has7dData={has7dData}
            onPredictionComplete={handlePredictionComplete}
          />
        );
      case 'bulk':
        return (
          <BulkCsvPage
            batches={batches}
            summary={summary}
            distribution={distribution}
            timeline={timeline}
            timelineRange={timelineRange}
            onTimelineRangeChange={(next) => void handleTimelineRangeChange(next)}
            recentEvents={history?.events ?? []}
            has7dData={has7dData}
            onPredictionComplete={handlePredictionComplete}
          />
        );
      case 'performance':
        return (
          <ModelPerformancePage
            performance={performance}
            confusionMatrix={confusionMatrix}
            modelInfo={modelInfo}
            onRefresh={() => void fetchResearchReports()}
          />
        );
      case 'history':
        return <HistoryPage history={history} onCleared={() => void fetchAnalytics()} />;
      case 'about':
        return <AboutPage modelInfo={modelInfo} />;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <AppShell
        activePage={activePage === 'analytics' ? 'analyze' : activePage}
        onNavigate={setActivePage}
        totalAnalyzed={summary?.total_texts_analyzed ?? 0}
        modelName={modelInfo?.selected_model ?? 'Linear SVM'}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activePage === 'analytics' ? 'analyze' : activePage}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </AppShell>
    </MotionConfig>
  );
}
