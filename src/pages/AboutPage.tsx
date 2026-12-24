import { ArrowRight } from 'lucide-react';
import { BlueprintCard } from '../components/motion/BlueprintCard';
import { EMOTION_ORDER, EMOTIONS } from '../constants/emotions';
import type { ModelInfo } from '../types/emotiscope';

interface AboutPageProps {
  modelInfo: ModelInfo | null;
}

export function AboutPage({ modelInfo }: AboutPageProps) {
  const featureEntries = Object.entries(modelInfo?.feature_configuration ?? {});
  const paramEntries = Object.entries(modelInfo?.model_parameters ?? {});

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#89F336]">
            Text Emotion Intelligence &amp; Analytics Platform
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            About AffectSignal
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#A6A6B0]">
            AffectSignal — <span className="text-white">Every word carries a signal.</span>{' '}
            Built with a responsive React analytics interface and a Python Flask inference service
            running a pre-trained classical machine learning pipeline — TF-IDF vectorization followed
            by a Linear Support Vector Machine.
          </p>
        </div>

        <img
          src="/affectsignal-logo.png"
          alt="AffectSignal logo"
          className="h-auto w-52 shrink-0 object-contain sm:w-60"
        />
      </div>

      {/* Pipeline diagram */}
      <BlueprintCard className="p-6 sm:p-8">
        <h2 className="mb-6 font-display text-xl font-semibold text-white">Inference Pipeline</h2>
        <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-7">
          {[
            {
              step: '01',
              title: 'Input Validation',
              desc: 'Text or CSV column validated for type, length, and encoding.',
            },
            {
              step: '02',
              title: 'TF-IDF Transform',
              desc: 'Frozen saved vectorizer converts tokens and bigrams into sparse weights.',
            },
            {
              step: '03',
              title: 'Linear SVM Predict',
              desc: 'One-vs-rest hyperplanes score all six classes without retraining.',
            },
            {
              step: '04',
              title: 'Label Mapping',
              desc: 'Class integer maps cleanly to one of six human emotion categories.',
            },
          ].map((node, idx) => (
            <div key={node.step} className="contents">
              <div className="rounded-xl border border-white/[0.08] bg-[#0B0B0C] p-4 md:col-span-1 lg:col-span-1">
                <span className="font-mono text-[11px] text-[#89F336]">{node.step}</span>
                <h3 className="mt-1.5 text-sm font-semibold text-white">{node.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#8E8E98]">{node.desc}</p>
              </div>
              {idx < 3 && (
                <div className="hidden justify-center md:flex">
                  <ArrowRight className="h-4 w-4 text-[#89F336]/70" />
                </div>
              )}
            </div>
          ))}
        </div>
      </BlueprintCard>

      {/* Model Configuration & Parameters */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <BlueprintCard className="p-6">
          <h2 className="font-display text-lg font-semibold text-white">
            TF-IDF Feature Configuration
          </h2>
          <p className="mt-1 mb-4 text-xs text-[#8E8E98]">
            Loaded read-only from the attached model bundle
          </p>
          <dl className="divide-y divide-white/[0.06]">
            <div className="flex items-center justify-between py-2.5 text-xs">
              <dt className="text-[#8E8E98]">Vocabulary size</dt>
              <dd className="font-mono text-white tabular-nums">
                {modelInfo?.vocabulary_size.toLocaleString() ?? '5,000'}
              </dd>
            </div>
            {featureEntries.map(([key, val]) => (
              <div key={key} className="flex items-center justify-between py-2.5 text-xs">
                <dt className="font-mono text-[#8E8E98]">{key}</dt>
                <dd className="font-mono text-white">
                  {Array.isArray(val) ? `(${val.join(', ')})` : val === null ? 'None' : String(val)}
                </dd>
              </div>
            ))}
          </dl>
        </BlueprintCard>

        <BlueprintCard className="p-6">
          <h2 className="font-display text-lg font-semibold text-white">
            Linear SVM Classifier Parameters
          </h2>
          <p className="mt-1 mb-4 text-xs text-[#8E8E98]">
            {modelInfo?.algorithm_family ?? 'Classical Machine Learning (Linear SVM)'}
          </p>
          <dl className="divide-y divide-white/[0.06]">
            {paramEntries.map(([key, val]) => (
              <div key={key} className="flex items-center justify-between py-2.5 text-xs">
                <dt className="font-mono text-[#8E8E98]">{key}</dt>
                <dd className="font-mono text-white">{val === null ? 'None' : String(val)}</dd>
              </div>
            ))}
            <div className="flex items-center justify-between py-2.5 text-xs">
              <dt className="text-[#8E8E98]">Calibrated probabilities</dt>
              <dd className="font-mono text-[#89F336]">No (margin-based)</dd>
            </div>
          </dl>
        </BlueprintCard>
      </div>

      {/* Six Emotion Classes */}
      <BlueprintCard className="p-6">
        <h2 className="font-display text-lg font-semibold text-white">Six Emotion Classes</h2>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EMOTION_ORDER.map((key, idx) => {
            const meta = EMOTIONS[key];
            const Icon = meta.icon;
            return (
              <div
                key={key}
                className="rounded-lg border border-white/[0.07] bg-[#0B0B0C] p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="inline-flex items-center gap-2 text-sm font-semibold"
                    style={{ color: meta.color }}
                  >
                    <Icon className="h-4 w-4" />
                    {meta.label}
                  </span>
                  <span className="font-mono text-[11px] text-[#6E6E78] tabular-nums">
                    class {idx}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#A6A6B0]">{meta.description}</p>
              </div>
            );
          })}
        </div>
      </BlueprintCard>

      {/* Limitations & Data Handling */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <BlueprintCard className="space-y-3 p-6">
          <h2 className="font-display text-lg font-semibold text-white">
            Linear SVM Limitations
          </h2>
          <p className="text-sm leading-relaxed text-[#A6A6B0]">
            LinearSVC separates classes using maximum-margin hyperplanes under squared hinge loss.
            Because raw decision function outputs are unbounded signed distances — not calibrated
            probabilities — AffectSignal deliberately avoids converting them into misleading
            confidence percentages.
          </p>
          <p className="text-sm leading-relaxed text-[#A6A6B0]">
            As a bag-of-n-grams model, it excels at fast, interpretable lexical cues but can miss
            sarcasm, multi-sentence coreference, or out-of-vocabulary slang.
          </p>
        </BlueprintCard>

        <BlueprintCard className="space-y-3 p-6">
          <h2 className="font-display text-lg font-semibold text-white">
            Stateless Session Design
          </h2>
          <p className="text-sm leading-relaxed text-[#A6A6B0]">
            No external database, user accounts, or third-party AI APIs are used. Predictions are
            executed strictly by the local Python Flask backend using the saved Joblib artifact.
          </p>
          <p className="text-sm leading-relaxed text-[#A6A6B0]">
            Uploaded CSV files are parsed in memory and discarded immediately after inference.
            Session analytics retain only event IDs, UTC timestamps, predicted labels, character
            lengths, and durations — never raw user text.
          </p>
        </BlueprintCard>
      </div>
    </div>
  );
}
