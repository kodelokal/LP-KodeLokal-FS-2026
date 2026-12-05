"use client";

import * as React from "react";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { NumberInput } from "@astryxdesign/core/NumberInput";
import { DateInput } from "@astryxdesign/core/DateInput";
import { Switch } from "@astryxdesign/core/Switch";

/**
 * Admin form fields built on Astryx primitives.
 *
 * The admin forms stay uncontrolled (FormData + server actions): the value
 * lives in local state seeded from defaultValue, and Astryx writes the native
 * form value through `htmlName` (or `name`, for DateInput).
 *
 * Native-only attributes that Astryx does not model — `required`, `minLength`,
 * `maxLength` — are spread through so the browser keeps validating exactly as
 * the old `.input-field` markup did. Astryx's `isRequired` only sets
 * aria-required and the "Wajib" label hint; it does not block submission.
 */

type NativeValidationExtras = {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
};

type ISODate = `${number}${number}${number}${number}-${number}${number}-${number}${number}`;

type BaseProps = {
  label: string;
  name?: string;
  defaultValue?: string | number;
  isDisabled?: boolean;
  description?: string;
};

export function TextField({
  label,
  name,
  defaultValue,
  value: controlledValue,
  onChange,
  type = "text",
  placeholder,
  isRequired,
  isDisabled,
  description,
  inputMode,
  isLabelHidden,
  required,
  minLength,
  autoComplete,
  startIcon,
}: BaseProps & {
  isLabelHidden?: boolean;
  value?: string;
  onChange?: (value: string) => void;
  type?: "text" | "number" | "email" | "password" | "search" | "tel" | "url";
  placeholder?: string;
  isRequired?: boolean;
  inputMode?: "text" | "numeric" | "decimal" | "email" | "tel" | "url" | "search";
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
  startIcon?: React.ReactNode;
}) {
  const isControlled = controlledValue !== undefined;
  const [localValue, setLocalValue] = React.useState(String(defaultValue ?? ""));
  const value = isControlled ? controlledValue : localValue;
  const isNumber = type === "number";
  const nativeValidation: NativeValidationExtras = { required, minLength };

  return (
    <TextInput
      label={label}
      htmlName={name}
      value={value}
      onChange={(next) => {
        if (!isControlled) setLocalValue(next);
        onChange?.(next);
      }}
      type={isNumber ? "text" : type}
      inputMode={isNumber ? "numeric" : inputMode}
      placeholder={placeholder}
      isRequired={isRequired ?? required}
      isDisabled={isDisabled}
      description={description}
      isLabelHidden={isLabelHidden}
      autoComplete={autoComplete}
      startIcon={startIcon}
      width="100%"
      {...nativeValidation}
    />
  );
}

export function TextAreaField({
  label,
  name,
  defaultValue,
  value: controlledValue,
  onChange,
  placeholder,
  rows = 3,
  isRequired,
  isDisabled,
  description,
  isLabelHidden,
  required,
  maxLength,
}: BaseProps & {
  isLabelHidden?: boolean;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  rows?: number;
  isRequired?: boolean;
  required?: boolean;
  maxLength?: number;
}) {
  const isControlled = controlledValue !== undefined;
  const [localValue, setLocalValue] = React.useState(String(defaultValue ?? ""));
  const value = isControlled ? controlledValue : localValue;
  const nativeValidation: NativeValidationExtras = { required };

  return (
    <TextArea
      label={label}
      htmlName={name}
      value={value}
      onChange={(next) => {
        if (!isControlled) setLocalValue(next);
        onChange?.(next);
      }}
      placeholder={placeholder}
      rows={rows}
      isRequired={isRequired ?? required}
      isDisabled={isDisabled}
      description={description}
      isLabelHidden={isLabelHidden}
      htmlMaxLength={maxLength}
      width="100%"
      {...nativeValidation}
    />
  );
}

export type SelectOption = { value: string; label: string };

export function SelectField({
  label,
  name,
  options,
  defaultValue,
  value: controlledValue,
  onChange,
  isDisabled,
  placeholder,
  description,
  isLabelHidden,
  isRequired,
}: {
  label: string;
  name?: string;
  options: SelectOption[];
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  isDisabled?: boolean;
  placeholder?: string;
  description?: string;
  isLabelHidden?: boolean;
  isRequired?: boolean;
}) {
  const isControlled = controlledValue !== undefined;
  const [localValue, setLocalValue] = React.useState(defaultValue ?? options[0]?.value ?? "");
  const value = isControlled ? controlledValue : localValue;

  return (
    <Selector
      label={label}
      htmlName={name}
      options={options}
      value={value}
      onChange={(next) => {
        if (!isControlled) setLocalValue(next ?? "");
        onChange?.(next ?? "");
      }}
      isDisabled={isDisabled}
      isRequired={isRequired}
      placeholder={placeholder}
      description={description}
      isLabelHidden={isLabelHidden}
      width="100%"
    />
  );
}

export function NumberField({
  label,
  name,
  defaultValue,
  value: controlledValue,
  onChange,
  min,
  max,
  step,
  isRequired,
  isDisabled,
  placeholder,
  description,
  isLabelHidden,
  hasNumberSteppers = true,
}: {
  label: string;
  name?: string;
  defaultValue?: number | null;
  value?: number | null;
  onChange?: (value: number | null) => void;
  min?: number | null;
  max?: number | null;
  step?: number | null;
  isRequired?: boolean;
  isDisabled?: boolean;
  placeholder?: string;
  description?: string;
  isLabelHidden?: boolean;
  hasNumberSteppers?: boolean;
}) {
  const isControlled = controlledValue !== undefined;
  const [localValue, setLocalValue] = React.useState<number | null>(defaultValue ?? null);
  const value = isControlled ? controlledValue : localValue;

  return (
    <NumberInput
      label={label}
      htmlName={name}
      value={value ?? null}
      onChange={(next) => {
        const normalized = Number.isFinite(next) ? next : null;
        if (!isControlled) setLocalValue(normalized);
        onChange?.(normalized);
      }}
      min={min ?? null}
      max={max ?? null}
      step={step ?? null}
      isRequired={isRequired}
      isDisabled={isDisabled}
      placeholder={placeholder}
      description={description}
      isLabelHidden={isLabelHidden}
      hasNumberSteppers={hasNumberSteppers}
      width="100%"
    />
  );
}

export function DateField({
  label,
  name,
  defaultValue,
  value: controlledValue,
  onChange,
  isRequired,
  isDisabled,
  description,
  isLabelHidden,
}: {
  label: string;
  name?: string;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
  isRequired?: boolean;
  isDisabled?: boolean;
  description?: string;
  isLabelHidden?: boolean;
}) {
  const isControlled = controlledValue !== undefined;
  const [localValue, setLocalValue] = React.useState(defaultValue ?? "");
  const value = isControlled ? controlledValue : localValue;
  // DateInput types its form attributes loosely; `name` reaches the native
  // control (and the hidden input) through its untyped rest props.
  const formName: { name?: string } = { name };

  return (
    <DateInput
      label={label}
      value={value ? (value as ISODate) : undefined}
      onChange={(next) => {
        const nextValue = next ?? "";
        if (!isControlled) setLocalValue(nextValue);
        onChange?.(nextValue);
      }}
      format="system_date"
      presentation="native"
      isRequired={isRequired}
      isDisabled={isDisabled}
      description={description}
      isLabelHidden={isLabelHidden}
      width="100%"
      {...formName}
    />
  );
}

export function CheckboxField({
  label,
  name,
  defaultChecked = false,
  checked: controlledChecked,
  onChange,
  isDisabled,
  description,
}: {
  label: string;
  name?: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  isDisabled?: boolean;
  description?: string;
}) {
  const isControlled = controlledChecked !== undefined;
  const [localChecked, setLocalChecked] = React.useState(defaultChecked);
  const checked = isControlled ? controlledChecked : localChecked;

  return (
    <CheckboxInput
      label={label}
      htmlName={name}
      value={checked}
      onChange={(next) => {
        if (!isControlled) setLocalChecked(next);
        onChange?.(next);
      }}
      isDisabled={isDisabled}
      description={description}
    />
  );
}

export function SwitchField({
  label,
  name,
  defaultChecked = false,
  checked: controlledChecked,
  onChange,
  isDisabled,
  description,
}: {
  label: string;
  name?: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  isDisabled?: boolean;
  description?: string;
}) {
  const isControlled = controlledChecked !== undefined;
  const [localChecked, setLocalChecked] = React.useState(defaultChecked);
  const checked = isControlled ? controlledChecked : localChecked;

  return (
    <Switch
      label={label}
      htmlName={name}
      value={checked}
      onChange={(next) => {
        if (!isControlled) setLocalChecked(next);
        onChange?.(next);
      }}
      isDisabled={isDisabled}
      description={description}
    />
  );
}
