import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import type { DataQualityProfile } from '../types/emotiscope';

interface DataQualityProfilerCardProps {
  profile: DataQualityProfile | null;
  loading?: boolean;
}

export function DataQualityProfilerCard({ profile, loading }: DataQualityProfilerCardProps) {
  if (loading) {
    return (
      <div className="rounded-xl border border-white/[0.08] bg-[#111113] p-6 text-center">
        <p className="font-mono text-xs text-[#89F336] animate-pulse">
          Profiling dataset quality and formatting...
        </p>
      </div>
    );
  }

  if (!profile) return null;

  const hasIssues = profile.missing_count > 0 || profile.duplicate_count > 0 || profile.whitespace_count > 0;

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#111113] p-6 space-y-5">
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#89F336]/30 bg-[#89F336]/10 text-[#89F336]">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              Smart Data Quality Profiler
            </h3>
            <p className="text-xs text-[#8E8E98]">
              Automated validation and structural inspection prior to model inference
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-medium ${
            hasIssues
              ? 'bg-[#E86F51]/15 text-[#F4B5A4] border border-[#E86F51]/30'
              : 'bg-[#89F336]/15 text-[#89F336] border border-[#89F336]/30'
          }`}
        >
          {hasIssues ? <AlertTriangle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
          {hasIssues ? 'Warnings Detected' : 'Quality Check Passed'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-white/[0.06] bg-[#0B0B0C] p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E6E78]">
            Total Records
          </div>
          <div className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
            {profile.total_records.toLocaleString()}
          </div>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-[#0B0B0C] p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E6E78]">
            Valid / Processed
          </div>
          <div className="mt-1 font-mono text-lg font-semibold text-[#89F336] tabular-nums">
            {profile.valid_count.toLocaleString()}
          </div>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-[#0B0B0C] p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E6E78]">
            Duplicates
          </div>
          <div className="mt-1 font-mono text-lg font-semibold text-[#F4B5A4] tabular-nums">
            {profile.duplicate_count.toLocaleString()}
          </div>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-[#0B0B0C] p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#6E6E78]">
            Avg Length
          </div>
          <div className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
            {profile.average_text_length} chars
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <h4 className="font-mono text-[11px] uppercase tracking-wider text-[#6E6E78]">
          Profiler Diagnostic Findings
        </h4>
        <div className="space-y-1.5">
          {profile.warnings.map((warn, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-lg border border-white/[0.06] bg-[#0B0B0C] px-3.5 py-2.5 text-xs text-[#C4C4CC]"
            >
              <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#89F336]" />
              <span>{warn}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
