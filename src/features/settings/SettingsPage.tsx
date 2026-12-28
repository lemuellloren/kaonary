import { useState, useEffect } from 'react';
import { ageAt, eligibleAge, profileError } from '../../utils/profile';
import { BirthdayField } from '../../components/ui/BirthdayField';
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

        <div className="field-grid profile-fields">
          <ProfileField
            field="name"
            label="Name"
            profile={profile}
            update={update}
            placeholder="e.g. Alex"
          />

          <Dropdown
            label="Gender"
            value={profile.gender ?? ''}
            onChange={(value) => update({ gender: value as Profile['gender'] })}
            options={genderOptions}
          />

          <BirthDate profile={profile} update={update} />

          <ProfileField
            field="height"
            label="Height in cm (optional)"
            profile={profile}
            update={update}
          />
          <ProfileField
            field="weight"
            label="Current weight (kg)"
            profile={profile}
            update={update}
          />
          <ProfileField
            field="goalWeight"
            label="Goal weight (kg)"
            profile={profile}
            update={update}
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
            <ProfileField key={key} field={key} label={label} profile={profile} update={update} />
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

function BirthDate({
  profile,
  update,
}: {
  profile: Profile;
  update: (p: Partial<Profile>) => void;
}) {
  const [draft, setDraft] = useState(profile.dateOfBirth ?? '');
  useEffect(() => setDraft(profile.dateOfBirth ?? ''), [profile.dateOfBirth]);
  const age = profile.dateOfBirth ? ageAt(profile.dateOfBirth) : null;
  return (
    <div className="settings-birth">
      <BirthdayField
        value={draft}
        optional
        showIncomplete={Boolean(draft)}
        onChange={(value) => {
          setDraft(value);
          if (!value) {
            update({ dateOfBirth: undefined, age: String(age ?? profile.age) });
            return;
          }
          const nextAge = eligibleAge(value);
          if (nextAge !== null) update({ dateOfBirth: value, age: String(nextAge) });
        }}
      />

      {age === null && (
        <ProfileField field="age" label="Age (optional)" profile={profile} update={update} />
      )}
    </div>
  );
}

function ProfileField({
  field,
  label,
  profile,
  update,
  placeholder,
}: {
  field: Parameters<typeof profileError>[0];
  label: string;
  profile: Profile;
  update: (patch: Partial<Profile>) => void;
  placeholder?: string;
}) {
  const saved = String(profile[field]);
  const [draft, setDraft] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const value = draft ?? saved;
  const error = profileError(field, value, true);
  const text = field === 'name' || field === 'height' || field === 'age';
  return (
    <Field
      label={label}
      placeholder={placeholder}
      type={text ? 'text' : 'number'}
      allowDecimal={field !== 'calories'}
      value={value}
      error={touched ? error : undefined}
      onBlur={() => setTouched(true)}
      onChange={(raw) => {
        const next = field === 'name' ? raw.slice(0, 40) : raw;
        if (profileError(field, next, true)) {
          setDraft(next);
          return;
        }
        setDraft(null);
        update({ [field]: text ? next : Number(next) });
      }}
    />
  );
}
