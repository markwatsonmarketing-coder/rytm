import React from 'react';

interface SoundLevelSliderProps {
  name: string;
  level: number | undefined;
  onChange: (level: number) => void;
  /** Called when the slider is released, so the new level can be heard at once. */
  onPreview?: () => void;
}

export const SoundLevelSlider: React.FC<SoundLevelSliderProps> = ({name, level = 1, onChange, onPreview}) => (
  <div className="mt-1 flex items-center gap-2 px-1">
    <input
      type="range"
      min={0.1}
      max={1}
      step={0.05}
      value={level}
      aria-label={`Głośność: ${name}`}
      onChange={(e) => onChange(Number(e.target.value))}
      onPointerUp={onPreview}
      onKeyUp={(e) => e.key.startsWith('Arrow') && onPreview?.()}
      className="min-w-0 flex-1 accent-[#0c3f80] dark:accent-[#6ec1e4]"
    />
    <span className="w-9 text-right font-mono text-[11px] text-[#4b4f58] tabular-nums dark:text-[#9cb1ca]">
      {Math.round(level * 100)}%
    </span>
  </div>
);
