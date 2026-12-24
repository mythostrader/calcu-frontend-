import React, { forwardRef, useEffect, useRef, useState } from 'react';

/**
 * Drop-in replacement for `<input type="number">` that preserves a local string
 * draft while focused so pressing Backspace on `0` clears the field instead of
 * snapping back to `0`.
 */
export const NumericInput = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(function NumericInput({ value, defaultValue, onChange, onFocus, onBlur, type, ...rest }, ref) {
  const isControlled = value !== undefined;
  const formatVal = (v: typeof value) =>
    v === undefined || v === null ? '' : String(v);

  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState<string>(() => formatVal(value));
  const prevValueRef = useRef(value);

  useEffect(() => {
    if (!isControlled) return;
    if (!isFocused) {
      setDraft(formatVal(value));
    } else if (prevValueRef.current !== value) {
      const parsedDraft = draft === '' || draft === '-' ? 0 : Number(draft);
      if (Number(value) !== parsedDraft) {
        setDraft(formatVal(value));
      }
    }
    prevValueRef.current = value;
  }, [value, isFocused, isControlled, draft]);

  return (
    <input
      ref={ref}
      type={type ?? 'number'}
      value={isControlled ? (isFocused ? draft : formatVal(value)) : undefined}
      defaultValue={!isControlled ? defaultValue : undefined}
      onFocus={(e) => {
        setIsFocused(true);
        if (isControlled) {
          setDraft(formatVal(value));
        }
        onFocus?.(e);
      }}
      onChange={(e) => {
        if (isControlled) {
          setDraft(e.target.value);
        }
        onChange?.(e);
      }}
      onBlur={(e) => {
        setIsFocused(false);
        if (isControlled) {
          setDraft(formatVal(value));
        }
        onBlur?.(e);
      }}
      {...rest}
    />
  );
});
