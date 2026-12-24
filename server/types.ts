export type EmotionLabel = 'sadness' | 'joy' | 'love' | 'anger' | 'fear' | 'surprise';

export const CANONICAL_EMOTIONS: EmotionLabel[] = [
  'sadness',
  'joy',
  'love',
  'anger',
  'fear',
  'surprise',
];

export const EMOTION_LABEL_TO_ID: Record<EmotionLabel, number> = {
  sadness: 0,
  joy: 1,
  love: 2,
  anger: 3,
  fear: 4,
  surprise: 5,
};

export const EMOTION_ID_TO_LABEL: Record<number, EmotionLabel> = {
  0: 'sadness',
  1: 'joy',
  2: 'love',
  3: 'anger',
  4: 'fear',
  5: 'surprise',
};

export const MAX_TEXT_LENGTH = Number(process.env.MAX_TEXT_LENGTH || 5000);
export const MAX_CSV_MB = Number(process.env.MAX_CSV_MB || 10);
export const MAX_CSV_BYTES = MAX_CSV_MB * 1024 * 1024;
export const MAX_BULK_ROWS = Number(process.env.MAX_BULK_ROWS || 10000);
export const MAX_HISTORY_EVENTS = Number(process.env.MAX_HISTORY_EVENTS || 5000);
export const MAX_BATCHES_RETAINED = Number(process.env.MAX_BATCHES_RETAINED || 50);
