"use client";

import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { DEFAULT_CATEGORIES, DEFAULT_UNITS, NEW_CATEGORY_VALUE, NEW_UNIT_VALUE } from "@/components/inventario/types";

type CreatableSelectProps = {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  newOptionValue: string;
  newOptionLabel: string;
  customPlaceholder: string;
};

export function CreatableSelect({
  id,
  label,
  value,
  onChange,
  options,
  newOptionValue,
  newOptionLabel,
  customPlaceholder,
}: CreatableSelectProps) {
  const [customMode, setCustomMode] = useState(() => Boolean(value) && !options.includes(value));
  const [customValue, setCustomValue] = useState(() => (value && !options.includes(value) ? value : ""));

  const selectOptions = useMemo(
    () => [
      ...options.map((o) => ({ value: o, label: o })),
      { value: newOptionValue, label: newOptionLabel },
    ],
    [options, newOptionValue, newOptionLabel],
  );

  const selectValue = customMode ? newOptionValue : value;

  const handleSelect = (v: string) => {
    if (v === newOptionValue) {
      setCustomMode(true);
      setCustomValue(value && !options.includes(value) ? value : "");
      return;
    }
    setCustomMode(false);
    onChange(v);
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select id={id} value={selectValue || options[0] || ""} onValueChange={handleSelect} options={selectOptions} />
      {customMode ? (
        <Input
          value={customValue}
          onChange={(e) => {
            setCustomValue(e.target.value);
            onChange(e.target.value);
          }}
          placeholder={customPlaceholder}
          autoFocus
        />
      ) : null}
    </div>
  );
}

export function CategorySelect(
  props: Omit<CreatableSelectProps, "options" | "newOptionValue" | "newOptionLabel" | "customPlaceholder"> & {
    extraCategories?: string[];
  },
) {
  const { extraCategories, ...rest } = props;
  const options = useMemo(() => {
    const set = new Set([...DEFAULT_CATEGORIES, ...(extraCategories ?? [])]);
    return Array.from(set);
  }, [extraCategories]);

  return (
    <CreatableSelect
      {...rest}
      options={options}
      newOptionValue={NEW_CATEGORY_VALUE}
      newOptionLabel="＋ Nueva categoría..."
      customPlaceholder="Nombre de la categoría"
    />
  );
}

export function UnitSelect(
  props: Omit<CreatableSelectProps, "options" | "newOptionValue" | "newOptionLabel" | "customPlaceholder">,
) {
  return (
    <CreatableSelect
      {...props}
      options={[...DEFAULT_UNITS]}
      newOptionValue={NEW_UNIT_VALUE}
      newOptionLabel="＋ Otra unidad..."
      customPlaceholder="Ej. bandeja, paquete..."
    />
  );
}
