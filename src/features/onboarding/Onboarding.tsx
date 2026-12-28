import { useLayoutEffect, useRef, useState } from 'react';
import { Activity, ArrowLeft, ArrowRight, Check, LockKeyhole, Target } from 'lucide-react';

import type { Profile } from '../../types/profile';
import {
  eligibleAge,
  profileError,
  kgPerPound,
  feetAndInches,
  centimeters,
} from '../../utils/profile';
import { BirthdayField } from '../../components/ui/BirthdayField';
import { karyAddress } from '../../utils/karyMessages';
import { fmtDecimal } from '../../utils/number';
import { Field } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import { getSuggestedTargets, type NutritionTargets } from '../../utils/nutritionTargets';
import './Onboarding.css';

const activityOptions: { label: string; value: Profile['activityLevel'] }[] = [
  { label: 'Sedentary — Little or no exercise', value: 'Sedentary' },
  { label: 'Lightly active — 1–3 days/week', value: 'Lightly active' },
  { label: 'Moderately active — 3–5 days/week', value: 'Moderately active' },
  { label: 'Very active — 6–7 days/week', value: 'Very active' },
  { label: 'Extra active — Physical job or intense training', value: 'Extra active' },
];

function Choices<T extends string>({
  label,
  values,
  value,
  choose,
  details,
  compact = false,
}: {
  label: string;
  values: readonly T[];
  value: T;
  choose: (v: T) => void;
  details?: string[];
  compact?: boolean;
}) {
  return (
    <fieldset className={'ob-choices' + (compact ? ' compact' : '')}>
      <legend>{label}</legend>
      <div>
        {values.map((item, i) => (
          <label key={item}>
            <input
              type="radio"
              name={label}
              checked={item === value}
              onChange={() => choose(item)}
            />
            <span>
              {item}
              {details && <small>{details[i]}</small>}
            </span>
            {!compact && item === value && <Check size={16} aria-hidden="true" />}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const targets = ['calories', 'protein', 'carbs', 'fat'] as const;
const labels = ['Calories (kcal)', 'Protein (g)', 'Carbs (g)', 'Fat (g)'];
const steps = ['Welcome', 'About you', 'Your goals', 'Daily targets', "You're ready"];

function TargetSummary({ values }: { values: NutritionTargets }) {
  return (
    <div className="ob-pair">
      {targets.map((k, i) => (
        <div key={k} className={'ob-summary-' + k}>
          <small>{labels[i]}</small>
          <b>{fmtDecimal(values[k])}</b>
        </div>
      ))}
    </div>
  );
}

export function Onboarding({
  profile,
  onChange,
  onFinish,
}: {
  profile: Profile;
  onChange: (p: Partial<Profile>) => void;
  onFinish: () => void;
}) {
  const [step, setStep] = useState(0);
  const content = useRef<HTMLDivElement>(null);
  const [attempted, setAttempted] = useState(false);
  const [birth, setBirth] = useState(profile.dateOfBirth ?? '');
  const age = eligibleAge(birth);
  const [unit, setUnit] = useState<'cm' | 'ft/in'>('cm');
  const [cm, setCm] = useState(profile.height);
  const [[ft, inch], setParts] = useState(() => feetAndInches(cm));
  const [mass, setMass] = useState<'kg' | 'lb'>('kg');
  const [weights, setWeights] = useState({
    weight: String(profile.weight),
    goalWeight: String(profile.goalWeight),
  });
  const [draft, setDraft] = useState({
    calories: String(profile.calories),
    protein: String(profile.protein),
    carbs: String(profile.carbs),
    fat: String(profile.fat),
  });
  const [applied, setApplied] = useState(false);
  const suggestion = getSuggestedTargets({ ...profile, age: age === null ? '' : String(age) });
  const used =
    applied &&
    suggestion !== null &&
    targets.every((key) => draft[key].trim() !== '' && Number(draft[key]) === suggestion[key]);

  function applyTargets() {
    if (!suggestion) return;
    setDraft({
      calories: String(suggestion.calories),
      protein: String(suggestion.protein),
      carbs: String(suggestion.carbs),
      fat: String(suggestion.fat),
    });
    setApplied(true);
  }

  useLayoutEffect(() => {
    const el = content.current;
    if (el) {
      el.querySelector('h1')?.setAttribute('tabindex', '-1');
      el.querySelector('h1')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }, [step]);
  function move(next: number) {
    setAttempted(false);
    setStep(next);
  }
  const errors: Record<string, string> = {};
  if (step === 1) {
    errors.name = profileError('name', profile.name);
    const heightError = profileError('height', cm);
    if (unit === 'cm') errors.height = heightError;
    else {
      if (!ft || Number(ft) < 3 || Number(ft) > 8) errors.feet = 'Enter 3–8 ft.';
      if (!inch || !(Number(inch) >= 0 && Number(inch) < 12))
        errors.inches = 'Enter 0 to under 12 in.';
      if (!errors.feet && !errors.inches && heightError)
        errors.inches =
          Number(cm) < 100 ? 'At 3 ft, enter at least 3.38 in.' : 'At 8 ft, enter up to 2.42 in.';
    }
  }
  if (step === 2) {
    for (const key of ['weight', 'goalWeight'] as const) {
      const error = profileError(key, weights[key]);
      errors[key] = error && mass === 'lb' ? 'Enter 2.21–1,102.31 lb.' : error;
    }
  }
  if (step === 3) for (const key of targets) errors[key] = profileError(key, draft[key]);

  function next() {
    if ((step === 1 && age === null) || Object.values(errors).some(Boolean)) {
      setAttempted(true);
      requestAnimationFrame(() =>
        content.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    if (step === 1)
      onChange({ name: profile.name.trim(), dateOfBirth: birth, age: String(age), height: cm });
    if (step === 2)
      onChange({ weight: Number(weights.weight), goalWeight: Number(weights.goalWeight) });
    if (step === 3)
      onChange({
        calories: Number(draft.calories),
        protein: Number(draft.protein),
        carbs: Number(draft.carbs),
        fat: Number(draft.fat),
      });
    if (step === 4) onFinish();
    else move(step + 1);
  }

  return (
    <div className="onboarding">
      <div className="ob-wrap">
        <div className="ob-top">
          <div className="brand">
            <img className="brand-logo" src="/favicon.svg" alt="" />
            <b>KAONARY</b>
          </div>
          <span>Step {step + 1} of 5</span>
        </div>
        <div
          className="ob-progress"
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={1}
          aria-valuemax={5}
          aria-valuenow={step + 1}
          aria-valuetext={steps[step] + ', step ' + (step + 1) + ' of 5'}
        >
          {steps.map((s, i) => (
            <i key={s} className={i <= step ? 'done' : ''} />
          ))}
        </div>
        <div className="ob-content" ref={content} key={step}>
          {step === 0 && (
            <>
              <PageHeader
                page="onboarding"
                eyebrow="YOUR NUTRITION COMPANION"
                title={
                  <>
                    Welcome to <em>KAONARY!</em>
                  </>
                }
                message="Let's build a stronger you."
              />
              <p>
                Set up your daily targets in a few steps. You can adjust them anytime in Settings.
              </p>
              <div className="ob-list">
                {(
                  [
                    [Target, 'Set personal goals', 'Start with a calorie estimate you can edit.'],
                    [Activity, 'Track your day', 'See meals, macros and water together.'],
                    [
                      LockKeyhole,
                      'Keep your data local',
                      'No account needed. Export a backup anytime.',
                    ],
                  ] as const
                ).map(([Icon, title, body]) => (
                  <div key={title}>
                    <Icon size={20} aria-hidden="true" />
                    <div>
                      <b>{title}</b>
                      <small>{body}</small>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <h1>About you</h1>
              <p>These details help personalize your calorie estimate.</p>
              <div className="ob-card">
                <Field
                  label="Name"
                  error={attempted ? errors.name : undefined}
                  value={profile.name}
                  onChange={(v) => onChange({ name: v.slice(0, 40) })}
                  placeholder="Your name"
                />
                <Choices
                  label="Sex"
                  compact
                  values={['Male', 'Female'] as const}
                  value={profile.gender ?? ''}
                  choose={(gender) => onChange({ gender: gender || undefined })}
                />
                <BirthdayField showIncomplete={attempted} value={birth} onChange={setBirth} />
                <Choices
                  label="Height unit"
                  compact
                  values={['cm', 'ft/in'] as const}
                  value={unit}
                  choose={(u) => {
                    setUnit(u);
                  }}
                />
                {unit === 'cm' ? (
                  <Field
                    type="number"
                    label="Height (cm)"
                    error={attempted ? errors.height : undefined}
                    value={cm}
                    onChange={(v) => {
                      setCm(v);
                      setParts(feetAndInches(v));
                    }}
                  />
                ) : (
                  <div className="ob-pair">
                    <Field
                      type="number"
                      allowDecimal={false}
                      label="Feet"
                      error={attempted ? errors.feet : undefined}
                      value={ft}
                      onChange={(v) => {
                        setParts([v, inch]);
                        setCm(centimeters(v, inch));
                      }}
                    />
                    <Field
                      type="number"
                      label="Inches"
                      error={attempted ? errors.inches : undefined}
                      value={inch}
                      onChange={(v) => {
                        setParts([ft, v]);
                        setCm(centimeters(ft, v));
                      }}
                    />
                  </div>
                )}
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <h1>Your goals</h1>
              <p>Choose what fits your routine right now.</p>
              <div className="ob-card">
                <Choices
                  label="Weight unit"
                  compact
                  values={['kg', 'lb'] as const}
                  value={mass}
                  choose={setMass}
                />
                <div className="ob-pair" key={mass}>
                  {(['weight', 'goalWeight'] as const).map((k, i) => (
                    <Field
                      key={k}
                      label={(i ? 'Goal' : 'Current') + ' weight (' + mass + ')'}
                      type="number"
                      error={attempted ? errors[k] : undefined}
                      value={
                        mass === 'kg' || !weights[k] || weights[k] === '.'
                          ? weights[k]
                          : String(Number((Number(weights[k]) / kgPerPound).toFixed(2)))
                      }
                      onChange={(v) =>
                        setWeights((w) => ({
                          ...w,
                          [k]:
                            mass === 'kg' || !v || v === '.'
                              ? v
                              : String(Number((Number(v) * kgPerPound).toFixed(10))),
                        }))
                      }
                    />
                  ))}
                </div>
                <Choices
                  label="Activity level"
                  values={activityOptions.map((o) => o.value)}
                  details={activityOptions.map((o) => o.label.split(' — ')[1])}
                  value={profile.activityLevel}
                  choose={(activityLevel) => onChange({ activityLevel })}
                />
                <Choices
                  label="Fitness goal"
                  values={['Build muscle', 'Lose weight', 'Maintain weight'] as const}
                  value={profile.goal}
                  choose={(goal) => onChange({ goal })}
                />
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <h1>Daily targets</h1>
              <p>Use the estimates or set your own targets.</p>
              <div className="ob-card">
                <div className="ob-estimate">
                  <h2>Suggested daily targets</h2>
                  {suggestion ? (
                    <TargetSummary values={suggestion} />
                  ) : (
                    <small>
                      {!profile.gender
                        ? 'Select your sex in About you to see estimates.'
                        : 'These measurements don’t give an estimate within the supported range.'}{' '}
                      You can still enter your own targets below.
                    </small>
                  )}
                  <button
                    type="button"
                    className="secondary"
                    disabled={used || !suggestion}
                    onClick={applyTargets}
                  >
                    {used ? (
                      <>
                        <Check size={16} aria-hidden="true" />
                        Applied
                      </>
                    ) : (
                      'Use suggested targets'
                    )}
                  </button>
                </div>
                <div className="ob-pair">
                  {targets.map((key, i) => (
                    <Field
                      key={key}
                      type="number"
                      allowDecimal={i !== 0}
                      label={labels[i]}
                      error={attempted ? errors[key] : undefined}
                      value={draft[key]}
                      onChange={(v) => {
                        if (draft[key] === v) return;
                        setApplied(false);
                        setDraft((d) => ({ ...d, [key]: v }));
                      }}
                    />
                  ))}
                </div>
                <small>
                  These calorie and macro estimates are starting points, not individualized medical
                  recommendations.
                </small>
              </div>
            </>
          )}
          {step === 4 && (
            <>
              <PageHeader
                page="onboarding-success"
                eyebrow="SETUP COMPLETE"
                title={
                  <>
                    You're ready, <em>{profile.name.trim().split(/\s+/)[0]}!</em>
                  </>
                }
                message={'You got this' + karyAddress(profile.gender) + '!'}
              />
              <div className="ob-card">
                <h2>Your daily targets</h2>
                <TargetSummary values={profile} />
              </div>
              <p>
                Start on Today to log meals and water. Save foods in Library and see your trends in
                Progress.
              </p>
            </>
          )}
        </div>
        <div className="ob-footer">
          {step > 0 && (
            <button className="secondary" onClick={() => move(step - 1)}>
              <ArrowLeft size={16} />
              Back
            </button>
          )}
          <button className="primary" onClick={next}>
            {step === 4 ? 'Go to dashboard' : step === 0 ? 'Get started' : 'Continue'}
            {step !== 4 && <ArrowRight size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}
