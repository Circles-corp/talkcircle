import { useState, type JSX } from "react";

type AuthFieldType = "text" | "email" | "password";

interface AuthFieldProps {
  id: string;
  label: string;
  type: AuthFieldType;
  value: string;
  error: string | null;
  autoComplete: string;
  maxLength: number;
  hint?: string;
  prefix?: string;
  uppercase?: boolean;
  onChange: (value: string) => void;
  onBlur: () => void;
}

export function AuthField({
  id,
  label,
  type,
  value,
  error,
  autoComplete,
  maxLength,
  hint,
  prefix,
  uppercase = false,
  onChange,
  onBlur,
}: AuthFieldProps): JSX.Element {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword && isPasswordVisible ? "text" : type;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [
    error === null ? null : errorId,
    hint === undefined ? null : hintId,
  ]
    .filter((part) => part !== null)
    .join(" ");

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <div
        className={
          error === null
            ? "flex min-h-12 items-center rounded-control border border-line bg-surface px-3 focus-within:border-ink"
            : "flex min-h-12 items-center rounded-control border border-danger bg-surface px-3"
        }
      >
        {prefix === undefined ? null : (
          <span aria-hidden="true" className="pr-0.5 text-ink-muted">
            {prefix}
          </span>
        )}
        <input
          id={id}
          name={id}
          type={inputType}
          value={value}
          autoComplete={autoComplete}
          autoCapitalize={uppercase ? "characters" : "none"}
          autoCorrect="off"
          spellCheck={false}
          maxLength={maxLength}
          aria-invalid={error !== null}
          aria-describedby={describedBy === "" ? undefined : describedBy}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          onBlur={onBlur}
          className={
            uppercase
              ? "min-w-0 flex-1 bg-transparent py-3 text-base uppercase outline-none"
              : "min-w-0 flex-1 bg-transparent py-3 text-base outline-none"
          }
        />
        {isPassword ? (
          <button
            type="button"
            aria-label={isPasswordVisible ? "Hide password" : "Show password"}
            aria-pressed={isPasswordVisible}
            onClick={() => {
              setIsPasswordVisible((current) => !current);
            }}
            className="min-h-11 pl-3 text-sm font-bold"
          >
            {isPasswordVisible ? "Hide" : "Show"}
          </button>
        ) : null}
      </div>
      {error === null ? null : (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
      {hint === undefined ? null : (
        <p id={hintId} className="text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
