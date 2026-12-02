import { useEffect, useRef } from 'react';

interface CheckboxProps {
  checked: boolean;
  indeterminate?: boolean | undefined;
  disabled?: boolean | undefined;
  label: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

/** Bootstrap `.form-check-input`. Not in the tab order: the grid cell owns focus and Space toggles it. */
export function Checkbox({ checked, indeterminate = false, disabled, label, onChange }: CheckboxProps) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      className="form-check-input bsdg-checkbox"
      checked={checked}
      disabled={disabled}
      aria-label={label}
      aria-checked={indeterminate ? 'mixed' : checked}
      tabIndex={-1}
      onChange={onChange}
      // Keep the click from also triggering row-click selection.
      onClick={(e) => e.stopPropagation()}
    />
  );
}
