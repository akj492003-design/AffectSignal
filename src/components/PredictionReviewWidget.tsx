import { useState, useEffect } from 'react';
import { AlertCircle, Check, Edit3, ShieldAlert } from 'lucide-react';
import { EMOTION_ORDER, formatEmotionLabel } from '../constants/emotions';
import { emotiscopeApi } from '../services/api';
import type { ReviewAssessmentResponse } from '../types/emotiscope';

interface PredictionReviewWidgetProps {
  text: string;
  predictionId?: string;
  initialEmotion?: string;
  onCorrected?: (correctedEmotion: string) => void;
}

export function PredictionReviewWidget({
  text,
  predictionId,
  initialEmotion,
  onCorrected,
}: PredictionReviewWidgetProps) {
  const [assessment, setAssessment] = useState<ReviewAssessmentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [selectedEmotion, setSelectedEmotion] = useState(initialEmotion || 'joy');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    emotiscopeApi
      .assessReview(text)
      .then((res) => {
        if (active) {
          setAssessment(res);
          setSelectedEmotion(res.predicted_emotion);
        }
      })
      .catch(() => {
        // Fallback assessment
        if (active) {
          setAssessment({
            predicted_emotion: initialEmotion || 'joy',
            class_id: 0,
            highest_score: 1.0,
            second_highest_score: 0.8,
            margin: 0.2,
            review_indicator: 'moderate',
            competing_emotion: 'unknown',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [text, initialEmotion]);

  const handleSaveCorrection = async () => {
    if (!predictionId) {
      setSuccessMsg('Correction noted for session.');
      setEditing(false);
      if (onCorrected) onCorrected(selectedEmotion);
      return;
    }

    setSubmitting(true);
    setSuccessMsg(null);
    try {
      await emotiscopeApi.correctReview(predictionId, selectedEmotion);
      setSuccessMsg('Prediction correction saved successfully.');
      setEditing(false);
      if (onCorrected) onCorrected(selectedEmotion);
    } catch {
      setSuccessMsg('Failed to save correction to server.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-white/[0.08] bg-[#111113] p-4 text-center">
        <p className="font-mono text-xs text-[#89F336] animate-pulse">
          Assessing decision margin confidence...
        </p>
      </div>
    );
  }

  if (!assessment) return null;

  const isReviewSuggested = assessment.review_indicator === 'review_suggested' || assessment.margin < 0.2;

  return (
    <div
      className={`rounded-xl border p-5 space-y-4 ${
        isReviewSuggested
          ? 'border-[#E86F51]/40 bg-[#E86F51]/10'
          : 'border-white/[0.08] bg-[#111113]'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
              isReviewSuggested
                ? 'border-[#E86F51]/50 bg-[#E86F51]/20 text-[#F4B5A4]'
                : 'border-[#89F336]/30 bg-[#89F336]/10 text-[#89F336]'
            }`}
          >
            {isReviewSuggested ? <ShieldAlert className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          </div>
          <div>
            <h4 className="font-display text-sm font-semibold text-white">
              Prediction Review & Margin Analysis
            </h4>
            <p className="text-[11px] text-[#A6A6B0]">
              Decision margin: <span className="font-mono text-white font-medium">{assessment.margin.toFixed(4)}</span>{' '}
              ({isReviewSuggested ? 'Review Suggested' : 'Strong Margin'})
            </p>
          </div>
        </div>

        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#0B0B0C] px-3 py-1.5 text-xs font-medium text-[#A6A6B0] hover:border-white/[0.25] hover:text-white"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Correct Label
          </button>
        )}
      </div>

      {editing ? (
        <div className="space-y-3 border-t border-white/[0.08] pt-4">
          <label className="block text-xs font-medium text-[#A6A6B0]">
            Select Correct Emotion Label
          </label>
          <div className="flex flex-wrap gap-2">
            {EMOTION_ORDER.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setSelectedEmotion(em)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  selectedEmotion === em
                    ? 'bg-[#89F336] text-[#0B0B0C] font-semibold'
                    : 'border border-white/[0.1] bg-[#0B0B0C] text-[#A6A6B0] hover:text-white'
                }`}
              >
                {formatEmotionLabel(em)}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={handleSaveCorrection}
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#89F336] px-4 py-2 text-xs font-semibold text-[#0B0B0C] hover:bg-[#9FF759]"
            >
              <Check className="h-3.5 w-3.5" />
              Save Correction
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="rounded-lg border border-white/[0.1] px-3.5 py-2 text-xs text-[#A6A6B0] hover:text-white"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between text-xs text-[#8E8E98]">
          <span>
            Competing emotion: <span className="font-mono text-white">{formatEmotionLabel(assessment.competing_emotion)}</span>
          </span>
          {successMsg && <span className="font-mono text-[#89F336]">{successMsg}</span>}
        </div>
      )}
    </div>
  );
}
