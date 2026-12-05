"use client";

import * as React from "react";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Switch } from "@astryxdesign/core/Switch";

/**
 * Admin form fields built on Astryx primitives.
 *
 * They keep the existing forms uncontrolled (FormData + server actions): the
 * value lives in local state seeded from defaultValue, and Astryx writes the
 * hidden/native form value through htmlName.
 */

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
}: BaseProps & {
  isLabelHidden?: boolean;
  value?: string;
  onChange?: (value: string) => void;
  type?: "text" | "number" | "email" | "password" | "search" | "tel" | "url";
  placeholder?: string;
  isRequired?: boolean;
  inputMode?: "text" | "numeric" | "decimal" | "email" | "tel" | "url" | "search";
}) {
  const isControlled = controlledValue !== undefined;
  const [localValue, setLocalValue] = React.useState(String(defaultValue ?? ""));
  const value = isControlled ? controlledValue : localValue;
  const isNumber = type === "number";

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
      isRequired={isRequired}
      isDisabled={isDisabled}
      description={description}
      isLabelHidden={isLabelHidden}
      width="100%"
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
}: BaseProps & {
  isLabelHidden?: boolean;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  rows?: number;
  isRequired?: boolean;
}) {
  const isControlled = controlledValue !== undefined;
  const [localValue, setLocalValue] = React.useState(String(defaultValue ?? ""));
  const value = isControlled ? controlledValue : localValue;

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
      isRequired={isRequired}
      isDisabled={isDisabled}
      description={description}
      isLabelHidden={isLabelHidden}
      width="100%"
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
      placeholder={placeholder}
      description={description}
      isLabelHidden={isLabelHidden}
      width="100%"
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
