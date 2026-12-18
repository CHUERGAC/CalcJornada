import React, { useEffect, useRef, useState } from 'react';

interface NumericInputProps {
  id: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  allowDecimal?: boolean;
  allowNegative?: boolean;
  suffix?: string;
  ariaLabel?: string;
  describedBy?: string;
  disabled?: boolean;
  enterKeyHint?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';
  className?: string;
}

function formatForInput(value: number, allowDecimal: boolean): string {
  if (!Number.isFinite(value)) return '0';
  if (!allowDecimal) return String(Math.round(value));
  return String(value).replace('.', ',');
}

export const NumericInput: React.FC<NumericInputProps> = ({
  id,
  value,
  onChange,
  min = 0,
  max,
  allowDecimal = false,
  allowNegative = false,
  suffix,
  ariaLabel,
  describedBy,
  disabled = false,
  enterKeyHint = 'done',
  className = '',
}) => {
  const [text, setText] = useState<string>(() => formatForInput(value, allowDecimal));
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isFocused) {
      setText(formatForInput(value, allowDecimal));
    }
  }, [value, isFocused, allowDecimal]);

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    if (disabled) return;
    setIsFocused(true);
    if (value === 0) {
      setText('');
      return;
    }
    const target = e.currentTarget;
    window.setTimeout(() => {
      if (document.activeElement === target) {
        try {
          target.select();
          target.setSelectionRange(0, target.value.length);
        } catch {
          // Ignorar si el navegador no soporta setSelectionRange
        }
      }
    }, 0);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setText(raw);

    const trimmed = raw.trim();
    if (trimmed === '' || trimmed === '-') {
      onChange(0);
      return;
    }

    const normalized = raw.replace(/\s+/g, '').replace(',', '.');
    const parsed = Number(normalized);

    if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
      if (!allowNegative && parsed < 0) {
        onChange(0);
      } else {
        onChange(parsed);
      }
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    const normalized = text.replace(/\s+/g, '').replace(',', '.').trim();
    const emptyFallback = allowNegative ? 0 : min;
    const parsed =
      normalized === '' || normalized === '-' ? emptyFallback : Number(normalized);
    let finalVal =
      Number.isNaN(parsed) || !Number.isFinite(parsed) ? emptyFallback : parsed;

    if (!allowNegative && finalVal < min) {
      finalVal = min;
    }
    if (max !== undefined && finalVal > max) {
      finalVal = max;
    }
    if (!allowDecimal) {
      finalVal = Math.trunc(finalVal);
    }
    onChange(finalVal);
    setText(formatForInput(finalVal, allowDecimal));
  };

  const handleToggleSign = () => {
    if (!allowNegative || disabled) return;
    if (value === 0) {
      const nextText = text.startsWith('-') ? text.slice(1) : `-${text}`;
      setText(nextText);
      inputRef.current?.focus();
      return;
    }
    const nextVal = -value;
    onChange(nextVal);
    setText(formatForInput(nextVal, allowDecimal));
  };

  return (
    <div className={`relative flex items-center ${className}`}>
      {allowNegative && (
        <button
          type="button"
          onClick={handleToggleSign}
          disabled={disabled}
          aria-label="Cambiar signo positivo o negativo"
          title="Cambiar signo (+ / −)"
          className="mr-1 inline-flex min-h-[44px] sm:min-h-[40px] min-w-[34px] items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-1.5 font-mono text-sm font-semibold text-slate-700 hover:bg-slate-100 active:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer shrink-0"
        >
          ±
        </button>
      )}
      <div className="relative flex-1 min-w-0 flex items-center">
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode={allowDecimal ? 'decimal' : 'numeric'}
          enterKeyHint={enterKeyHint}
          autoComplete="off"
          placeholder="0"
          value={text}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          aria-label={ariaLabel}
          aria-describedby={describedBy}
          disabled={disabled}
          className={`w-full min-h-[44px] sm:min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-right font-mono text-base sm:text-sm font-medium text-slate-900 placeholder:text-slate-300 tabular-nums transition-colors focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${
            suffix ? 'pr-10' : ''
          }`}
        />
        {suffix && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 text-xs font-medium text-slate-500 select-none"
          >
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
};
