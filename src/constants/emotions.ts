import {
  CloudRain,
  Flame,
  Heart,
  ShieldAlert,
  Sparkles,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import type { EmotionLabel } from '../types/emotiscope';

export interface EmotionMeta {
  key: EmotionLabel;
  label: string;
  color: string;
  description: string;
  shortNote: string;
  icon: LucideIcon;
}

export const EMOTION_ORDER: EmotionLabel[] = [
  'sadness',
  'joy',
  'love',
  'anger',
  'fear',
  'surprise',
];

export const EMOTIONS: Record<EmotionLabel, EmotionMeta> = {
  sadness: {
    key: 'sadness',
    label: 'Sadness',
    color: '#73A6D6',
    description: 'Reflects sorrow, loss, disappointment, emptiness, or subdued low mood.',
    shortNote: 'Melancholic & subdued tone',
    icon: CloudRain,
  },
  joy: {
    key: 'joy',
    label: 'Joy',
    color: '#89F336',
    description: 'Captures happiness, optimism, excitement, fulfillment, and positive energy.',
    shortNote: 'Positive & elevated tone',
    icon: Sun,
  },
  love: {
    key: 'love',
    label: 'Love',
    color: '#E595A8',
    description: 'Signals affection, warmth, devotion, gratitude, or deep emotional attachment.',
    shortNote: 'Warm & affectionate tone',
    icon: Heart,
  },
  anger: {
    key: 'anger',
    label: 'Anger',
    color: '#E86F51',
    description: 'Indicates frustration, hostility, outrage, resentment, or sharp confrontation.',
    shortNote: 'Intense & confrontational tone',
    icon: Flame,
  },
  fear: {
    key: 'fear',
    label: 'Fear',
    color: '#B59ED9',
    description: 'Expresses anxiety, apprehension, vulnerability, uncertainty, or perceived threat.',
    shortNote: 'Anxious & cautious tone',
    icon: ShieldAlert,
  },
  surprise: {
    key: 'surprise',
    label: 'Surprise',
    color: '#F0C75E',
    description: 'Denotes astonishment, disbelief, sudden realization, or unexpected reaction.',
    shortNote: 'Unexpected & startled tone',
    icon: Sparkles,
  },
};

export function getEmotionMeta(emotion: string | null | undefined): EmotionMeta {
  const key = (emotion || '').trim().toLowerCase() as EmotionLabel;
  return EMOTIONS[key] || {
    key: 'joy',
    label: emotion ? emotion.charAt(0).toUpperCase() + emotion.slice(1) : 'None yet',
    color: '#8E8E98',
    description: 'Unclassified emotion category.',
    shortNote: 'Unclassified',
    icon: Sparkles,
  };
}

export function formatEmotionLabel(emotion: string | null | undefined): string {
  if (!emotion) return '—';
  return emotion.charAt(0).toUpperCase() + emotion.slice(1).toLowerCase();
}

export function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}
