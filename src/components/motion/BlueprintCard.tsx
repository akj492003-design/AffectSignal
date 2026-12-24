import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface BlueprintCardProps {
  children: ReactNode;
  className?: string;
  highlight?: boolean;
  delay?: number;
}

/**
 * Single-elevation glassmorphic dark panel with subtle Blueprint Morph corner accents on hover.
 */
export function BlueprintCard({
  children,
  className = '',
  highlight = false,
  delay = 0,
}: BlueprintCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`group relative rounded-xl border glass-panel transition-colors duration-200 ${
        highlight
          ? 'border-[#89F336]/35 hover:border-[#89F336]/70'
          : 'border-white/[0.08] hover:border-white/[0.18]'
      } ${className}`}
    >
      {/* Blueprint Morph corner reticles */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-px -left-px h-2.5 w-2.5 rounded-tl-xl border-t border-l border-[#89F336]/0 transition-all duration-300 group-hover:h-4 group-hover:w-4 group-hover:border-[#89F336]/80"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-px -bottom-px h-2.5 w-2.5 rounded-br-xl border-r border-b border-[#89F336]/0 transition-all duration-300 group-hover:h-4 group-hover:w-4 group-hover:border-[#89F336]/80"
      />
      {children}
    </motion.div>
  );
}
