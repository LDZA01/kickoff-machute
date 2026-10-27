'use client';
import { useState, type AriaAttributes, type ComponentProps, type ReactNode } from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';
export interface SelectOption {
  value: string | number;
  label: ReactNode;
  disabled?: boolean;
}
interface SelectProps extends AriaAttributes {
  options: readonly SelectOption[];
  value?: string | number;
  defaultValue?: string | number;
  onValueChange?: (value: string) => void;
  name?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  onBlur?: ComponentProps<typeof SelectPrimitive.Trigger>['onBlur'];
  ref?: ComponentProps<typeof SelectPrimitive.Trigger>['ref'];
}
const EMPTY_OPTION = '__machute_empty_option__';
/** Shared themed control; Radix preserves native form submission and keyboard navigation. */
export function Select({
  options,
  value,
  defaultValue,
  onValueChange,
  name,
  id,
  className,
  disabled,
  required,
  onBlur,
  ref,
  ...aria
}: SelectProps) {
  const [internal, setInternal] = useState(String(defaultValue ?? options[0]?.value ?? ''));
  const selected = value === undefined ? internal : String(value);
  const placeholder = options.find((option) => String(option.value) === '')?.label;
  return (
    <SelectPrimitive.Root
      name={name}
      value={selected}
      disabled={disabled}
      required={required}
      onValueChange={(next) => {
        const resolved = next === EMPTY_OPTION ? '' : next;
        if (value === undefined) setInternal(resolved);
        onValueChange?.(resolved);
      }}
    >
      <SelectPrimitive.Trigger
        ref={ref}
        id={id}
        data-value={selected}
        className={cn('select-trigger', className)}
        onBlur={onBlur}
        {...aria}
      >
        <span className="select-value">
          <SelectPrimitive.Value placeholder={placeholder} />
        </span>
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="select-chevron" size={16} aria-hidden="true" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          className="select-content"
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          align="start"
        >
          <SelectPrimitive.ScrollUpButton className="select-scroll">
            <ChevronUp size={16} aria-hidden="true" />
          </SelectPrimitive.ScrollUpButton>
          <SelectPrimitive.Viewport className="select-viewport">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={String(option.value)}
                data-value={String(option.value)}
                value={String(option.value) || EMPTY_OPTION}
                disabled={option.disabled}
                className="select-item"
              >
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator className="select-indicator">
                  <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
          <SelectPrimitive.ScrollDownButton className="select-scroll">
            <ChevronDown size={16} aria-hidden="true" />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
