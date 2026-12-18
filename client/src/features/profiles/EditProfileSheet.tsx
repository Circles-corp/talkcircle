import {
  RiArrowLeftLine,
  RiArrowRightSLine,
  RiPencilLine,
  RiUser3Line,
} from "@remixicon/react";
import { useCallback, useEffect, useState, type JSX } from "react";
import { slideClass, useSlideClose } from "../../lib/useSlideClose.ts";
import type { ProfileView } from "../../types/profile.ts";
import { EditFieldPage } from "./EditFieldPage.tsx";
import { FIELD_SPECS, type EditableField } from "./editFields.ts";
import { ICON_EDGE } from "../../components/iconEdge.ts";

export type EditStart = "list" | "status";

const ROW = "flex min-h-11 w-full items-stretch pl-3.5 text-start text-[13px]";
const ROW_VALUE =
  "flex min-w-0 flex-1 items-center gap-1.5 border-b border-line pr-3.5";

interface FieldRowProps {
  label: string;
  value: string;
  onOpen: () => void;
}

function FieldRow({ label, value, onOpen }: FieldRowProps): JSX.Element {
  return (
    <button type="button" onClick={onOpen} className={`${ROW} text-ink`}>
      <span className="flex w-[84px] shrink-0 items-center">{label}</span>
      <span className={ROW_VALUE}>
        <span
          className={`flex-1 truncate ${value === "" ? "text-icon-muted" : "text-ink"}`}
        >
          {value === "" ? label : value}
        </span>
      </span>
    </button>
  );
}

interface FieldLayerProps {
  field: EditableField;
  savedValue: string;
  slides: boolean;
  onLeave: () => void;
  onSaved: () => void;
}

function FieldLayer({
  field,
  savedValue,
  slides,
  onLeave,
  onSaved,
}: FieldLayerProps): JSX.Element {
  const layer = useSlideClose(onLeave);
  const leave = slides ? layer.close : onLeave;

  return (
    <div
      onAnimationEnd={layer.onAnimationEnd}
      className={`absolute inset-0 flex flex-col bg-canvas pt-[env(safe-area-inset-top)] ${slides ? slideClass(layer.isClosing) : ""}`}
    >
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col overflow-y-auto">
        <EditFieldPage
          field={field}
          savedValue={savedValue}
          onCancel={leave}
          onSaved={() => {
            onSaved();
            leave();
          }}
        />
      </div>
    </div>
  );
}

interface EditProfileSheetProps {
  profile: ProfileView;
  start: EditStart;
  onClose: () => void;
  onSaved: () => void;
}

export function EditProfileSheet({
  profile,
  start,
  onClose,
  onSaved,
}: EditProfileSheetProps): JSX.Element {
  const [openField, setOpenField] = useState<EditableField | null>(
    start === "status" ? "status" : null,
  );
  const sheet = useSlideClose(onClose);
  const closeSheet = sheet.close;
  const backToList = useCallback(() => {
    setOpenField(null);
  }, []);

  useEffect(() => {
    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key === "Escape" && openField === null) {
        closeSheet();
      }
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [openField, closeSheet]);

  const values: Record<EditableField, string> = {
    displayName: profile.displayName,
    status: profile.status,
    bio: profile.bio,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        openField === null ? "Edit profile" : FIELD_SPECS[openField].title
      }
      onAnimationEnd={sheet.onAnimationEnd}
      className={`fixed inset-0 z-40 flex flex-col bg-canvas pt-[env(safe-area-inset-top)] ${slideClass(sheet.isClosing)}`}
    >
      <div
        inert={openField !== null}
        className="mx-auto flex w-full max-w-xl flex-1 flex-col overflow-y-auto"
      >
        <div className="flex h-12 items-center px-2.5">
          <button
            type="button"
            onClick={closeSheet}
            aria-label="Back"
            className="flex h-9 w-10 items-center px-1.5 text-ink"
          >
            <RiArrowLeftLine
              aria-hidden="true"
              size={18}
              className={ICON_EDGE}
            />
          </button>
          <h2 className="flex-1 text-center text-sm font-medium text-ink">
            Edit profile
          </h2>
          <span aria-hidden="true" className="w-10" />
        </div>

        <div className="flex justify-center pt-2 pb-4">
          <button
            type="button"
            disabled
            aria-label="Change your photo"
            className="relative flex size-20 items-center justify-center rounded-full bg-surface text-icon-muted disabled:cursor-default"
          >
            <RiUser3Line aria-hidden="true" size={36} />
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -bottom-0.5 flex size-[26px] items-center justify-center rounded-full bg-canvas text-ink ring-1 ring-line"
            >
              <RiPencilLine size={13} className={ICON_EDGE} />
            </span>
          </button>
        </div>

        <div className="border-t border-line">
          <FieldRow
            label="Name"
            value={values.displayName}
            onOpen={() => {
              setOpenField("displayName");
            }}
          />
          <div className={ROW}>
            <span className="flex w-[84px] shrink-0 items-center text-ink">
              Username
            </span>
            <span className={ROW_VALUE}>
              <span className="flex-1 truncate text-icon-muted">
                {profile.username}
              </span>
            </span>
          </div>
          <FieldRow
            label="Status"
            value={values.status}
            onOpen={() => {
              setOpenField("status");
            }}
          />
          <FieldRow
            label="Bio"
            value={values.bio}
            onOpen={() => {
              setOpenField("bio");
            }}
          />
          <button
            type="button"
            disabled
            className={`${ROW} text-ink disabled:cursor-default`}
          >
            <span className="flex w-[84px] shrink-0 items-center">Banner</span>
            <span className={`${ROW_VALUE} justify-end text-icon-muted`}>
              <span
                aria-hidden="true"
                className="size-4 rounded-full bg-[linear-gradient(135deg,#e9dcc6_0%,#c98b5a_100%)] ring-1 ring-line"
              />
              Cork gradient
              <RiArrowRightSLine
                aria-hidden="true"
                size={15}
                className={ICON_EDGE}
              />
            </span>
          </button>
          <button
            type="button"
            disabled
            className={`${ROW} text-ink disabled:cursor-default`}
          >
            <span className="flex w-[84px] shrink-0 items-center">Links</span>
            <span className={`${ROW_VALUE} justify-end text-icon-muted`}>
              Add links
              <RiArrowRightSLine
                aria-hidden="true"
                size={15}
                className={ICON_EDGE}
              />
            </span>
          </button>
        </div>
      </div>
      {openField === null ? null : (
        <FieldLayer
          key={openField}
          field={openField}
          savedValue={values[openField]}
          slides={start === "list"}
          onLeave={start === "list" ? backToList : closeSheet}
          onSaved={onSaved}
        />
      )}
    </div>
  );
}
