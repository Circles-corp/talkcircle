import { useState, type FormEvent, type JSX } from "react";
import { Link } from "react-router";
import { useLoginMutation } from "../app/api.ts";
import { ROUTES } from "../app/routes.ts";
import { AuthField } from "../features/auth/AuthField.tsx";
import { AuthLayout } from "../features/auth/AuthLayout.tsx";
import { FormBanner } from "../features/auth/FormBanner.tsx";
import { SubmitButton } from "../features/auth/SubmitButton.tsx";
import {
  checkEmail,
  checkLoginPassword,
  normalizeEmail,
} from "../features/auth/validation.ts";
import { toApiProblem } from "../lib/apiError.ts";

type LogInField = "email" | "password";
type LogInValues = Record<LogInField, string>;
type LogInErrors = Partial<Record<LogInField, string>>;

const FIELD_ORDER: readonly LogInField[] = ["email", "password"];

function fieldId(field: LogInField): string {
  return `login-${field}`;
}

function checkField(field: LogInField, values: LogInValues): string | null {
  switch (field) {
    case "email":
      return checkEmail(values.email);
    case "password":
      return checkLoginPassword(values.password);
  }
}

export default function LogInPage(): JSX.Element {
  const [login, { isLoading }] = useLoginMutation();
  const [values, setValues] = useState<LogInValues>({
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState<LogInErrors>({});
  const [banner, setBanner] = useState<string | null>(null);

  function updateField(field: LogInField, value: string): void {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);
    if (errors[field] !== undefined) {
      setErrors({
        ...errors,
        [field]: checkField(field, nextValues) ?? undefined,
      });
    }
  }

  function leaveField(field: LogInField): void {
    if (values[field] === "") {
      return;
    }
    setErrors({ ...errors, [field]: checkField(field, values) ?? undefined });
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (isLoading) {
      return;
    }
    setBanner(null);
    const nextErrors: LogInErrors = {};
    for (const field of FIELD_ORDER) {
      const message = checkField(field, values);
      if (message !== null) {
        nextErrors[field] = message;
      }
    }
    setErrors(nextErrors);
    const firstInvalid = FIELD_ORDER.find(
      (field) => nextErrors[field] !== undefined,
    );
    if (firstInvalid !== undefined) {
      document.getElementById(fieldId(firstInvalid))?.focus();
      return;
    }

    try {
      await login({
        email: normalizeEmail(values.email),
        password: values.password,
      }).unwrap();
    } catch (error: unknown) {
      setBanner(toApiProblem(error).message);
    }
  }

  return (
    <AuthLayout
      sticker="MEMBERS"
      title="Welcome back"
      subtitle="Log in to your circles."
    >
      <FormBanner message={banner} />
      <form
        noValidate
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="flex flex-col gap-4"
      >
        <AuthField
          id={fieldId("email")}
          label="Email"
          type="email"
          value={values.email}
          error={errors.email ?? null}
          autoComplete="email"
          maxLength={254}
          onChange={(value) => {
            updateField("email", value);
          }}
          onBlur={() => {
            leaveField("email");
          }}
        />
        <AuthField
          id={fieldId("password")}
          label="Password"
          type="password"
          value={values.password}
          error={errors.password ?? null}
          autoComplete="current-password"
          maxLength={1000}
          onChange={(value) => {
            updateField("password", value);
          }}
          onBlur={() => {
            leaveField("password");
          }}
        />
        <SubmitButton
          label="Log in"
          busyLabel="Logging in..."
          isBusy={isLoading}
        />
      </form>
      <p className="text-center text-sm text-ink-muted">
        New here?{" "}
        <Link to={ROUTES.signup} className="font-medium text-ink underline">
          Join with an invite
        </Link>
      </p>
    </AuthLayout>
  );
}
