import { useState, type FormEvent, type JSX } from "react";
import { Link, useSearchParams } from "react-router";
import {
  useGetRegistrationInfoQuery,
  useRegisterMutation,
} from "../app/api.ts";
import { APP_NAME } from "../app/brand.ts";
import { ROUTES } from "../app/routes.ts";
import { AuthField } from "../features/auth/AuthField.tsx";
import { AuthLayout } from "../features/auth/AuthLayout.tsx";
import { FormBanner } from "../features/auth/FormBanner.tsx";
import { SubmitButton } from "../features/auth/SubmitButton.tsx";
import {
  checkDisplayName,
  checkEmail,
  checkInvite,
  checkNewPassword,
  checkUsername,
  normalizeEmail,
  normalizeInvite,
  normalizeUsername,
} from "../features/auth/validation.ts";
import { toApiProblem, type ApiProblem } from "../lib/apiError.ts";

type SignUpField = "invite" | "name" | "username" | "email" | "password";
type SignUpValues = Record<SignUpField, string>;
type SignUpErrors = Partial<Record<SignUpField, string>>;

interface ServerOutcome {
  fieldErrors: SignUpErrors;
  banner: string | null;
}

const FIELD_ORDER: readonly SignUpField[] = [
  "invite",
  "name",
  "username",
  "email",
  "password",
];

const SERVER_PATHS: Readonly<Record<string, SignUpField>> = {
  inviteCode: "invite",
  displayName: "name",
  username: "username",
  email: "email",
  password: "password",
};

function fieldId(field: SignUpField): string {
  return `signup-${field}`;
}

function focusField(field: SignUpField): void {
  document.getElementById(fieldId(field))?.focus();
}

function checkField(
  field: SignUpField,
  values: SignUpValues,
  isInviteRequired: boolean,
): string | null {
  switch (field) {
    case "invite":
      return checkInvite(values.invite, isInviteRequired);
    case "name":
      return checkDisplayName(values.name);
    case "username":
      return checkUsername(values.username);
    case "email":
      return checkEmail(values.email);
    case "password":
      return checkNewPassword(values.password);
  }
}

function checkAll(
  values: SignUpValues,
  isInviteRequired: boolean,
): SignUpErrors {
  const errors: SignUpErrors = {};
  for (const field of FIELD_ORDER) {
    const message = checkField(field, values, isInviteRequired);
    if (message !== null) {
      errors[field] = message;
    }
  }
  return errors;
}

function readServerProblem(problem: ApiProblem): ServerOutcome {
  switch (problem.code) {
    case "INVITE_REQUIRED":
    case "INVALID_INVITE":
      return { fieldErrors: { invite: problem.message }, banner: null };
    case "USERNAME_TAKEN":
      return { fieldErrors: { username: problem.message }, banner: null };
    case "EMAIL_TAKEN":
      return { fieldErrors: { email: problem.message }, banner: null };
    case "CONFLICT":
      return {
        fieldErrors: {},
        banner:
          "That username or email is already registered. Try another username, or log in.",
      };
    case "VALIDATION_ERROR": {
      const fieldErrors: SignUpErrors = {};
      for (const issue of problem.fieldIssues) {
        const field = SERVER_PATHS[issue.path];
        if (field !== undefined) {
          fieldErrors[field] = issue.message;
        }
      }
      const hasFieldErrors = Object.keys(fieldErrors).length > 0;
      return {
        fieldErrors,
        banner: hasFieldErrors
          ? null
          : "Some details look wrong. Check them and try again.",
      };
    }
    default:
      return { fieldErrors: {}, banner: problem.message };
  }
}

export default function SignUpPage(): JSX.Element {
  const [searchParams] = useSearchParams();
  const { data: registration } = useGetRegistrationInfoQuery();
  const [register, { isLoading }] = useRegisterMutation();
  const [values, setValues] = useState<SignUpValues>(() => ({
    invite: normalizeInvite(searchParams.get("invite") ?? ""),
    name: "",
    username: "",
    email: "",
    password: "",
  }));
  const [errors, setErrors] = useState<SignUpErrors>({});
  const [banner, setBanner] = useState<string | null>(null);

  const isInviteRequired = registration?.mode !== "open";
  const showInvite = isInviteRequired || values.invite !== "";

  function updateField(field: SignUpField, value: string): void {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);
    if (errors[field] !== undefined) {
      const message = checkField(field, nextValues, isInviteRequired);
      setErrors({ ...errors, [field]: message ?? undefined });
    }
  }

  function leaveField(field: SignUpField): void {
    if (values[field] === "") {
      return;
    }
    const message = checkField(field, values, isInviteRequired);
    setErrors({ ...errors, [field]: message ?? undefined });
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();
    if (isLoading) {
      return;
    }
    setBanner(null);
    const nextErrors = checkAll(values, isInviteRequired);
    setErrors(nextErrors);
    const firstInvalid = FIELD_ORDER.find(
      (field) => nextErrors[field] !== undefined,
    );
    if (firstInvalid !== undefined) {
      focusField(firstInvalid);
      return;
    }

    const inviteCode = normalizeInvite(values.invite);
    try {
      await register({
        inviteCode: inviteCode === "" ? undefined : inviteCode,
        username: normalizeUsername(values.username),
        email: normalizeEmail(values.email),
        password: values.password,
        displayName: values.name.trim(),
      }).unwrap();
    } catch (error: unknown) {
      const outcome = readServerProblem(toApiProblem(error));
      setErrors(outcome.fieldErrors);
      setBanner(outcome.banner);
      const firstServerField = FIELD_ORDER.find(
        (field) => outcome.fieldErrors[field] !== undefined,
      );
      if (firstServerField !== undefined) {
        focusField(firstServerField);
      }
    }
  }

  return (
    <AuthLayout
      sticker={isInviteRequired ? "INVITE ONLY" : "NEW HERE"}
      title={`Join ${APP_NAME}`}
      subtitle={
        isInviteRequired
          ? "Invite-only beta"
          : "Fans of football, films and books"
      }
    >
      <FormBanner message={banner} />
      <form
        noValidate
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="flex flex-col gap-4"
      >
        {showInvite ? (
          <AuthField
            id={fieldId("invite")}
            label="Invite code"
            type="text"
            value={values.invite}
            error={errors.invite ?? null}
            autoComplete="off"
            maxLength={32}
            uppercase
            hint="From a friend or a founding creator. Letters and numbers."
            onChange={(value) => {
              updateField("invite", value);
            }}
            onBlur={() => {
              leaveField("invite");
            }}
          />
        ) : null}
        <AuthField
          id={fieldId("name")}
          label="Your name"
          type="text"
          value={values.name}
          error={errors.name ?? null}
          autoComplete="name"
          maxLength={50}
          hint="Shown on your profile and pins."
          onChange={(value) => {
            updateField("name", value);
          }}
          onBlur={() => {
            leaveField("name");
          }}
        />
        <AuthField
          id={fieldId("username")}
          label="Username"
          type="text"
          value={values.username}
          error={errors.username ?? null}
          autoComplete="username"
          maxLength={40}
          prefix="@"
          hint="3-20 characters: a-z, 0-9 or _. You can change it later."
          onChange={(value) => {
            updateField("username", value);
          }}
          onBlur={() => {
            leaveField("username");
          }}
        />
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
          autoComplete="new-password"
          maxLength={200}
          hint="At least 8 characters."
          onChange={(value) => {
            updateField("password", value);
          }}
          onBlur={() => {
            leaveField("password");
          }}
        />
        <SubmitButton
          label="Create account"
          busyLabel="Creating your account…"
          isBusy={isLoading}
        />
      </form>
      <p className="text-center text-sm text-ink-muted">
        Already have an account?{" "}
        <Link to={ROUTES.login} className="font-medium text-ink underline">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
