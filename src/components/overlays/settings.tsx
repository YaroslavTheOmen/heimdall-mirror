import {
  type Dispatch,
  type KeyboardEvent,
  type SetStateAction,
  useState,
} from "react";

import type { AppSettings } from "../../types.ts";
import { Icon } from "../workspace/workspace.tsx";

import "./settings.css";
import "./overlay-window.css";

const HEX_COLOR_MASK = /^#[0-9A-Fa-f]{6}$/;
const HEX_ALPHA_COLOR_MASK = /^#[0-9A-Fa-f]{8}$/;

type ThemeField = keyof AppSettings["theme"];
type EditableField = "chatPreviewLength" | ThemeField;
type DraftValues = Record<EditableField, string>;

interface ThemeFieldConfig {
  key: ThemeField;
  label: string;
  maxLength: number;
}

const THEME_FIELDS = [
  { key: "textColor", label: "Text Color", maxLength: 7 },
  { key: "backgroundColor", label: "Background Color", maxLength: 7 },
  { key: "accentColor", label: "Accent Color", maxLength: 7 },
  { key: "surfaceColor", label: "Surface Color", maxLength: 9 },
] as const satisfies readonly ThemeFieldConfig[];

interface SettingsProps {
  closeOverlay: () => void;
  appSettings: AppSettings;
  setAppSettings: Dispatch<SetStateAction<AppSettings>>;
}

function createDraftValues(appSettings: AppSettings): DraftValues {
  return {
    chatPreviewLength: String(appSettings.chatPreviewLength),
    textColor: appSettings.theme.textColor,
    backgroundColor: appSettings.theme.backgroundColor,
    accentColor: appSettings.theme.accentColor,
    surfaceColor: appSettings.theme.surfaceColor,
  };
}

function isValidThemeValue(field: ThemeField, value: string): boolean {
  return field === "surfaceColor"
    ? HEX_ALPHA_COLOR_MASK.test(value)
    : HEX_COLOR_MASK.test(value);
}

export default function Settings({
  closeOverlay,
  appSettings,
  setAppSettings,
}: SettingsProps) {
  const [editingField, setEditingField] = useState<EditableField | null>(null);
  const [drafts, setDrafts] = useState<DraftValues>(() =>
    createDraftValues(appSettings),
  );

  function getCurrentValue(field: EditableField): string {
    return field === "chatPreviewLength"
      ? String(appSettings.chatPreviewLength)
      : appSettings.theme[field];
  }

  function updateDraft(field: EditableField, value: string) {
    setDrafts((prev) => ({ ...prev, [field]: value }));
  }

  function resetDraft(field: EditableField) {
    updateDraft(field, getCurrentValue(field));
  }

  function startFieldEdit(field: EditableField) {
    resetDraft(field);
    setEditingField(field);
  }

  function cancelFieldEdit(field: EditableField) {
    resetDraft(field);
    setEditingField(null);
  }

  function saveField(field: EditableField) {
    const draft = drafts[field];

    if (field === "chatPreviewLength") {
      const value = Number(draft);

      if (draft.trim() === "" || !Number.isInteger(value) || value < 0) {
        cancelFieldEdit(field);
        return;
      }

      setAppSettings((prev) => ({
        ...prev,
        chatPreviewLength: value,
      }));
    } else {
      if (!isValidThemeValue(field, draft)) {
        cancelFieldEdit(field);
        return;
      }

      setAppSettings((prev) => ({
        ...prev,
        theme: {
          ...prev.theme,
          [field]: draft,
        },
      }));
    }

    setEditingField(null);
  }

  function setSearchType(searchType: AppSettings["searchType"]) {
    setAppSettings((prev) => ({
      ...prev,
      searchType,
    }));
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
    field: EditableField,
  ) {
    if (event.key === "Enter") {
      saveField(field);
      return;
    }

    if (event.key === "Escape") {
      cancelFieldEdit(field);
    }
  }

  return (
    <div className="overlay">
      <div className="overlay-content">
        <header className="overlay-header">
          <button
            aria-label="Back"
            className="overlay-back-button icon-button ripple-button"
            onClick={closeOverlay}
            type="button"
          >
            <Icon name="back" size={24} />
          </button>
        </header>

        <div className="overlay-scroll">
          <ul className="settings-chat-info-list">
            <li className="settings-field-grid settings-search-mode-grid">
              <p className="settings-field">
                {appSettings.searchType === "plain" ? "Plain" : "Regex"}
              </p>

              <label className="settings-search-mode-switch">
                <input
                  aria-label="Use regex search"
                  checked={appSettings.searchType === "regex"}
                  onChange={(event) =>
                    setSearchType(
                      event.currentTarget.checked ? "regex" : "plain",
                    )
                  }
                  type="checkbox"
                />

                <span className="settings-search-mode-slider" />
              </label>

              <span className="settings-label">Search mode</span>
            </li>

            <li className="settings-field-grid">
              {editingField === "chatPreviewLength" ? (
                <>
                  <input
                    aria-label="Chat preview length"
                    className="settings-field-input"
                    min={0}
                    onChange={(event) =>
                      updateDraft(
                        "chatPreviewLength",
                        event.currentTarget.value,
                      )
                    }
                    onKeyDown={(event) =>
                      handleKeyDown(event, "chatPreviewLength")
                    }
                    step={1}
                    type="number"
                    value={drafts.chatPreviewLength}
                  />

                  <FieldActions
                    onCancel={() => cancelFieldEdit("chatPreviewLength")}
                    onSave={() => saveField("chatPreviewLength")}
                  />
                </>
              ) : (
                <>
                  <p className="settings-field">
                    {appSettings.chatPreviewLength}
                  </p>

                  <EditButton
                    label="Edit chat preview length"
                    onClick={() => startFieldEdit("chatPreviewLength")}
                  />
                </>
              )}

              <span className="settings-label">Chat preview length</span>
            </li>
          </ul>

          <div className="overlay-delimiter-line" />

          <ul className="settings-theme-info-list">
            {THEME_FIELDS.map(({ key, label, maxLength }) => (
              <li className="settings-field-grid" key={key}>
                {editingField === key ? (
                  <>
                    <input
                      aria-label={label}
                      className="settings-field-input"
                      maxLength={maxLength}
                      onChange={(event) =>
                        updateDraft(key, event.currentTarget.value)
                      }
                      onKeyDown={(event) => handleKeyDown(event, key)}
                      spellCheck={false}
                      type="text"
                      value={drafts[key]}
                    />

                    <ColorBox color={drafts[key]} />

                    <FieldActions
                      onCancel={() => cancelFieldEdit(key)}
                      onSave={() => saveField(key)}
                    />
                  </>
                ) : (
                  <>
                    <p className="settings-field">{appSettings.theme[key]}</p>

                    <ColorBox color={appSettings.theme[key]} />

                    <EditButton
                      label={`Edit ${label.toLowerCase()}`}
                      onClick={() => startFieldEdit(key)}
                    />
                  </>
                )}

                <span className="settings-label">{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

interface EditButtonProps {
  label: string;
  onClick: () => void;
}

function EditButton({ label, onClick }: EditButtonProps) {
  return (
    <button
      aria-label={label}
      className="settings-field-edit-button icon-button ripple-button"
      onClick={onClick}
      type="button"
    >
      <Icon name="edit" size={24} />
    </button>
  );
}

interface FieldActionsProps {
  onSave: () => void;
  onCancel: () => void;
}

function FieldActions({ onSave, onCancel }: FieldActionsProps) {
  return (
    <div className="settings-field-actions">
      <button
        aria-label="Save"
        className="settings-field-save-button icon-button ripple-button"
        onClick={onSave}
        type="button"
      >
        <Icon name="check" size={24} />
      </button>

      <button
        aria-label="Cancel"
        className="settings-field-cancel-button icon-button ripple-button"
        onClick={onCancel}
        type="button"
      >
        <Icon name="reset" size={24} />
      </button>
    </div>
  );
}

interface ColorBoxProps {
  color: string;
}

function ColorBox({ color }: ColorBoxProps) {
  return (
    <div className="color-box">
      <div
        className="settings-color-preview"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}
