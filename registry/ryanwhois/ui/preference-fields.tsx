"use client"

import * as React from "react"

export type PreferenceField = {
  id: string
  label: string
  value: string
  options: readonly { value: string; label: string }[]
  disabled?: boolean
}

export type PreferenceFieldsProps = {
  legend: string
  fields: readonly PreferenceField[]
  onChange: (id: string, value: string) => void
  className?: string
  disabled?: boolean
}

/** A controlled, labelled group of native choices. The host owns persistence. */
export function PreferenceFields({
  legend,
  fields,
  onChange,
  className,
  disabled,
}: PreferenceFieldsProps) {
  const prefix = React.useId()
  return (
    <fieldset className={className} disabled={disabled}>
      <legend>{legend}</legend>
      {fields.map((field) => {
        const id = prefix + "-" + field.id
        return (
          <label key={field.id} htmlFor={id}>
            <span>{field.label}</span>
            <select
              id={id}
              value={field.value}
              disabled={field.disabled}
              onChange={(event) => onChange(field.id, event.currentTarget.value)}
            >
              {field.options.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        )
      })}
    </fieldset>
  )
}
