import type { ProfileUpdate } from "../../types/profile.ts";

export type EditableField = keyof Required<ProfileUpdate>;

export interface FieldSpec {
  title: string;
  max: number;
  placeholder: string;
  help: string;
  required: boolean;
  multiline: boolean;
}

export const FIELD_SPECS: Readonly<Record<EditableField, FieldSpec>> = {
  displayName: {
    title: "Name",
    max: 50,
    placeholder: "Your name",
    help: "This is the name people see on your profile.",
    required: true,
    multiline: false,
  },
  status: {
    title: "Status",
    max: 60,
    placeholder: "What are you watching or reading?",
    help: "Shows in the bubble next to your photo.",
    required: false,
    multiline: false,
  },
  bio: {
    title: "Bio",
    max: 160,
    placeholder: "Tell people about yourself",
    help: "",
    required: false,
    multiline: true,
  },
};

export function fieldError(field: EditableField, value: string): string {
  if (FIELD_SPECS[field].required && value.trim() === "") {
    return `${FIELD_SPECS[field].title} can't be empty`;
  }
  return "";
}
