import { useState } from "react";
import { supportsVibration } from "../audio/feedback";
import { Button, Dialog } from "../components/ui";
import type { Settings, ThemeSetting } from "../state/save";
import { resetSave, updateSave, useSave } from "../state/store";
import { platform } from "../platform/platform";

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 text-lg">
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-6 accent-(--color-accent)" />
    </label>
  );
}

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings } = useSave();
  const [confirmReset, setConfirmReset] = useState(false);
  const set = (change: Partial<Settings>) => updateSave((save) => ({ ...save, settings: { ...save.settings, ...change } }));
  const themes: { value: ThemeSetting; label: string }[] = [
    { value: "system", label: "Auto" },
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
  ];

  return (
    <Dialog
      open={open}
      title="Settings"
      onClose={() => {
        setConfirmReset(false);
        onClose();
      }}
    >
      <div className="mt-4 divide-y divide-line text-left">
        <Toggle label="Sound" checked={settings.sound} onChange={(sound) => set({ sound })} />
        {supportsVibration && <Toggle label="Vibration" checked={settings.haptics} onChange={(haptics) => set({ haptics })} />}
        <fieldset className="py-3">
          <legend className="mb-2 text-lg">Appearance</legend>
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1">
            {themes.map((theme) => (
              <label
                key={theme.value}
                className={`cursor-pointer rounded-xl py-2 text-center font-semibold has-focus-visible:outline-3 has-focus-visible:outline-accent ${
                  settings.theme === theme.value ? "bg-surface shadow-sm" : "text-muted"
                }`}
              >
                <input type="radio" name="theme" value={theme.value} checked={settings.theme === theme.value} onChange={() => set({ theme: theme.value })} className="sr-only" />
                {theme.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="py-3">
          {confirmReset ? (
            <div className="flex flex-col gap-2">
              <p className="text-muted">Delete all stars, Daily results and best scores on this device?</p>
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={() => setConfirmReset(false)}>Cancel</Button>
                <Button
                  className="bg-danger! text-white!"
                  onClick={() => {
                    resetSave();
                    setConfirmReset(false);
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="ghost" className="w-full text-danger!" onClick={() => setConfirmReset(true)}>
              Reset progress
            </Button>
          )}
        </div>
      </div>
      <p className="mt-2 text-sm text-muted">
        {platform.name === "web" ? "Progress and settings are stored only in this browser. Nothing is sent to a server." : platform.saveNote}
      </p>
      <Button variant="primary" className="mt-4 w-full" onClick={onClose}>
        Done
      </Button>
    </Dialog>
  );
}
