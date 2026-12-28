import {
  Download,
  Upload,
  LockKeyhole,
  Moon,
  ShieldCheck,
  Sun,
  Target,
  Trash2,
} from 'lucide-react';
import type { Profile } from '../../types/profile';
import { Dropdown, Field } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { safeNumber } from '../../utils/number';
import './SettingsPage.css';

const genderOptions = [
  { label: 'Male', value: 'Male' },
  { label: 'Female', value: 'Female' },
];

const goalOptions = [
  { label: 'Build muscle', value: 'Build muscle' },
  { label: 'Lose weight', value: 'Lose weight' },
  { label: 'Maintain weight', value: 'Maintain weight' },
];

export function SettingsPage({
  profile,
  update,
  theme,
  setTheme,
  exportData,
  importData,
  reset,
}: {
  profile: Profile;
  update: (p: Partial<Profile>) => void;
  theme: 'dark' | 'light';
  setTheme: (v: 'dark' | 'light') => void;
  exportData: () => void;
  importData: (f: File) => void;
  reset: () => void;
}) {
  return (
    <>
      <PageHeader
        page="settings"
        eyebrow="YOUR APP, YOUR RULES"
        title={
          <>
            Your <em>settings.</em>
          </>
        }
        message="Make it yours."
      />

      <div className="settings-section card">
        <div className="settings-title">
          <div>
            <h2>Profile & goals</h2>
            <p className="muted">Update your personal details and daily targets.</p>
          </div>
          <Target size={19} />
        </div>

        <div className="field-grid">
          <Field
            label="Name"
            value={profile.name}
            onChange={(v) => update({ name: v.slice(0, 40) })}
            placeholder="e.g. Alex"
          />

          <Dropdown
            label="Gender"
            value={profile.gender}
            onChange={(value) => update({ gender: value as Profile['gender'] })}
            options={genderOptions}
          />

          <Field label="Age (optional)" value={profile.age} onChange={(v) => update({ age: v })} />

          <Field
            label="Height in cm (optional)"
            value={profile.height}
            onChange={(v) => update({ height: v })}
          />

          <Field
            label="Current weight (kg)"
            value={String(profile.weight)}
            onChange={(v) => update({ weight: safeNumber(v, 1, 500) })}
            type="number"
          />

          <Field
            label="Goal weight (kg)"
            value={String(profile.goalWeight)}
            onChange={(v) => update({ goalWeight: safeNumber(v, 1, 500) })}
            type="number"
          />

          <Dropdown
            label="Goal"
            value={profile.goal}
            onChange={(value) => update({ goal: value as Profile['goal'] })}
            options={goalOptions}
          />

          {(
            [
              ['Calories (kcal)', 'calories'],
              ['Protein (g)', 'protein'],
              ['Carbs (g)', 'carbs'],
              ['Fat (g)', 'fat'],
            ] as const
          ).map(([label, key]) => (
            <Field
              key={key}
              label={label}
              value={String(profile[key])}
              onChange={(v) =>
                update({
                  [key]:
                    key === 'calories'
                      ? Math.round(safeNumber(v, 0, 10000))
                      : safeNumber(v, 0, 10000),
                } as Partial<Profile>)
              }
              type="number"
              allowDecimal={key !== 'calories'}
            />
          ))}
        </div>
      </div>

      <div className="settings-section card">
        <div className="settings-title">
          <div>
            <h2>Appearance</h2>
            <p className="muted">Choose the theme that feels right.</p>
          </div>
          <Sun size={19} />
        </div>

        <div className="theme-options">
          <button
            aria-pressed={theme === 'dark'}
            className={theme === 'dark' ? 'chosen' : ''}
            onClick={() => setTheme('dark')}
          >
            <Moon size={17} /> Dark mode
          </button>

          <button
            aria-pressed={theme === 'light'}
            className={theme === 'light' ? 'chosen' : ''}
            onClick={() => setTheme('light')}
          >
            <Sun size={17} /> Light mode
          </button>
        </div>
      </div>

      <div className="settings-section card">
        <div className="settings-title">
          <div>
            <h2>Data & privacy</h2>
            <p className="muted">Your data is stored in this browser on this device.</p>
          </div>
          <ShieldCheck size={19} />
        </div>

        <div className="privacy-note">
          <LockKeyhole size={18} />
          <p>
            <b>Private by design.</b> Kaonary does not use accounts, analytics, or a remote
            database. Browser storage is not encrypted by default. Keep your device locked and
            protect exported backups.
          </p>
        </div>

        <div className="settings-actions">
          <button className="primary" onClick={exportData}>
            <Download size={16} /> Export backup
          </button>

          <label className="secondary upload-btn">
            <Upload size={16} aria-hidden="true" /> Import backup
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importData(f);
                e.currentTarget.value = '';
              }}
            />
          </label>
        </div>

        <button className="danger-action" onClick={reset}>
          <Trash2 size={16} /> Delete all app data
        </button>
      </div>

      <p className="version-note">KAONARY · VERSION 1.2.0 · YOUR DATA STAYS YOURS</p>
    </>
  );
}
