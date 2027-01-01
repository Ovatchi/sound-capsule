interface RangeProps {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

export function Range({ label, value, display, ...range }: RangeProps) {
  return (
    <label className="flex items-center gap-3 text-sm">
      <span className="w-24">{label}</span>
      <input
        type="range"
        min={range.min}
        max={range.max}
        step={range.step}
        value={value}
        className="min-w-0 flex-1 accent-accent"
        onChange={(e) => range.onChange(Number(e.target.value))}
      />
      <span className="w-12 text-right text-muted">{display}</span>
    </label>
  );
}
