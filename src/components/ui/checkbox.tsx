'use client';
import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
export function Checkbox({ className, ...props }: Omit<ComponentProps<'input'>, 'type'>) {
  return <input type="checkbox" className={cn('checkbox-control', className)} {...props} />;
}
export function CheckboxOption({
  label,
  description,
  className,
  'aria-label': ariaLabel,
  'aria-describedby': describedBy,
  ...props
}: Omit<ComponentProps<'input'>, 'type' | 'children'> & {
  label: ReactNode;
  description?: ReactNode;
}) {
  const id = useId();
  return (
    <label className={cn('check-option', className)}>
      <Checkbox
        {...props}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabel ? undefined : `${id}-title`}
        aria-describedby={
          [describedBy, description ? `${id}-description` : undefined].filter(Boolean).join(' ') ||
          undefined
        }
      />
      <span className="check-option-copy">
        <span id={`${id}-title`} className="check-option-title">
          {label}
        </span>
        {description && (
          <span id={`${id}-description`} className="check-option-description">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
