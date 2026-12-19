import { useEffect, useRef, useState, type JSX } from "react";
import { useUpdateMyProfileMutation } from "../../app/api.ts";
import { ActionSpinner } from "../../components/ActionSpinner.tsx";
import { toApiProblem } from "../../lib/apiError.ts";
import { FIELD_SPECS, fieldError, type EditableField } from "./editFields.ts";

const INPUT =
  "block w-full resize-none rounded-none border-0 border-b border-ink bg-transparent py-2 text-[13px] leading-snug text-ink outline-none placeholder:text-icon-muted";

interface EditFieldPageProps {
  field: EditableField;
  savedValue: string;
  onCancel: () => void;
  onSaved: () => void;
}

export function EditFieldPage({
  field,
  savedValue,
  onCancel,
  onSaved,
}: EditFieldPageProps): JSX.Element {
  const spec = FIELD_SPECS[field];
  const [updateMyProfile, { isLoading }] = useUpdateMyProfileMutation();
  const [value, setValue] = useState(savedValue);
  const [saveError, setSaveError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (spec.multiline) {
      textareaRef.current?.focus();
      return;
    }
    inputRef.current?.focus();
  }, [spec.multiline]);

  useEffect(() => {
    function cancelOnEscape(event: KeyboardEvent): void {
      if (event.key === "Escape" && !isLoading) {
        onCancel();
      }
    }
    window.addEventListener("keydown", cancelOnEscape);
    return () => {
      window.removeEventListener("keydown", cancelOnEscape);
    };
  }, [isLoading, onCancel]);

  const inputError = fieldError(field, value);
  const canFinish = !isLoading && inputError === "";

  async function finish(): Promise<void> {
    if (!canFinish) {
      return;
    }
    const next = value.trim();
    if (next === savedValue.trim()) {
      onCancel();
      return;
    }
    setSaveError(null);
    try {
      await updateMyProfile({ [field]: next }).unwrap();
      onSaved();
    } catch (caught: unknown) {
      setSaveError(toApiProblem(caught).message);
    }
  }

  const inputId = `edit-${field}`;
  const countId = `edit-${field}-count`;
  const describedBy = `${countId} edit-${field}-error`;

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex h-12 items-center px-2.5">
        <button
          type="button"
          onClick={onCancel}
          disabled={isLoading}
          className="h-9 min-w-14 px-1.5 text-start text-[13px] text-ink"
        >
          Cancel
        </button>
        <h2 className="flex-1 text-center text-sm font-medium text-ink">
          {spec.title}
        </h2>
        <button
          type="button"
          onClick={() => {
            void finish();
          }}
          disabled={!canFinish}
          aria-busy={isLoading}
          className="flex h-9 min-w-14 items-center justify-end gap-1.5 px-1.5 text-[13px] font-medium text-tagin disabled:text-ink-muted"
        >
          {isLoading ? <ActionSpinner /> : null}
          {isLoading ? "Saving" : "Done"}
        </button>
      </div>

      <div className="px-4 py-3.5">
        <div className="flex justify-between text-[11px] text-icon-muted">
          <label htmlFor={inputId}>{spec.title}</label>
          <span id={countId}>
            {value.length}/{spec.max}
          </span>
        </div>
        {spec.multiline ? (
          <textarea
            ref={textareaRef}
            id={inputId}
            value={value}
            rows={3}
            maxLength={spec.max}
            placeholder={spec.placeholder}
            aria-invalid={inputError !== ""}
            aria-describedby={describedBy}
            onChange={(event) => {
              setValue(event.target.value);
            }}
            className={INPUT}
          />
        ) : (
          <input
            ref={inputRef}
            id={inputId}
            value={value}
            maxLength={spec.max}
            placeholder={spec.placeholder}
            aria-invalid={inputError !== ""}
            aria-describedby={describedBy}
            enterKeyHint="done"
            onChange={(event) => {
              setValue(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void finish();
              }
            }}
            className={INPUT}
          />
        )}
        <p
          id={`edit-${field}-error`}
          aria-live="polite"
          className="min-h-4 pt-1 text-[11px] text-danger"
        >
          {inputError}
        </p>
        {saveError === null ? null : (
          <p role="alert" className="pb-1 text-[11px] text-danger">
            {saveError}
          </p>
        )}
        {spec.help === "" ? null : (
          <p className="text-[11px] leading-normal text-icon-muted">
            {spec.help}
          </p>
        )}
      </div>
    </div>
  );
}
