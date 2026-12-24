import { useState } from 'react';
import { Activity, ArrowLeft, ArrowRight, Check, LockKeyhole, Target } from 'lucide-react';

import type { Profile } from '../../types/profile';
import { safeNumber, fmt } from '../../utils/number';
import { Dropdown, Field } from '../../components/ui/Field';
import { PageHeader } from '../../components/ui/PageHeader';
import './Onboarding.css';

const activityMultipliers: Record<Profile['activityLevel'], number> = {
  Sedentary: 1.2,
  'Lightly active': 1.375,
  'Moderately active': 1.55,
  'Very active': 1.725,
  'Extra active': 1.9,
};

const activityOptions = [
  { label: 'Sedentary — Little or no exercise', value: 'Sedentary' },
  { label: 'Lightly active — 1–3 days/week', value: 'Lightly active' },
  { label: 'Moderately active — 3–5 days/week', value: 'Moderately active' },
  { label: 'Very active — 6–7 days/week', value: 'Very active' },
  { label: 'Extra active — Physical job or intense training', value: 'Extra active' },
];

const getSuggestedCalories = (profile: Profile): number | null => {
  const age = Number(profile.age);
  const height = Number(profile.height);
  const weight = profile.weight;

  if (
    !profile.age.trim() ||
    !profile.height.trim() ||
    !Number.isFinite(age) ||
    age < 18 ||
    age > 100 ||
    !Number.isFinite(height) ||
    height < 100 ||
    height > 250 ||
    !Number.isFinite(weight) ||
    weight <= 0
  ) {
    return null;
  }

  const bmr = 10 * weight + 6.25 * height - 5 * age + (profile.gender === 'Male' ? 5 : -161);
  const tdee = bmr * activityMultipliers[profile.activityLevel];
  const adjustment =
    profile.goal === 'Build muscle' ? 200 : profile.goal === 'Lose weight' ? -300 : 0;

  return Math.max(500, Math.round((tdee + adjustment) / 50) * 50);
};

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
  const [goal, setGoal] = useState(profile.goal);
  const [validation, setValidation] = useState('');
  const [appliedSuggestion, setAppliedSuggestion] = useState<number | null>(null);

  const suggestedCalories = getSuggestedCalories(profile);
  const isSuggestionApplied = suggestedCalories !== null && appliedSuggestion === suggestedCalories;

  const next = () => {
    if (step === 1) {
      const age = Number(profile.age);
      const height = Number(profile.height);

      if (
        !profile.name.trim() ||
        !profile.weight ||
        profile.weight <= 0 ||
        !profile.goalWeight ||
        profile.goalWeight <= 0 ||
        !profile.age.trim() ||
        !profile.height.trim() ||
        !Number.isFinite(age) ||
        age < 18 ||
        age > 100 ||
        !Number.isFinite(height) ||
        height < 100 ||
        height > 250
      ) {
        setValidation(
          'Please enter your name and valid age, height, current weight, and goal weight.',
        );
        return;
      }
    }

    if (
      step === 3 &&
      (profile.calories < 500 || profile.protein < 0 || profile.carbs < 0 || profile.fat < 0)
    ) {
      setValidation('Please enter valid daily nutrition targets.');
      return;
    }

    setValidation('');
    setStep((s) => Math.min(4, s + 1));
  };

  const applySuggestedCalories = () => {
    if (suggestedCalories === null) return;

    onChange({ calories: suggestedCalories });
    setAppliedSuggestion(suggestedCalories);
  };

  return (
    <div className="onboarding">
      <div className="onboard-top">
        <div className="brand">
          <img className="brand-logo" src="/favicon.svg" alt="Kaonary" />
          <div>
            <b>KAONARY</b>
            <small>YOUR PERSONAL NUTRITION COMPANION</small>
          </div>
        </div>

        <span className="step-count">{step + 1} / 5</span>
      </div>

      <div className="onboard-content">
        {step === 0 && (
          <>
            <PageHeader
              page="onboarding"
              eyebrow="YOUR FITNESS JOURNEY STARTS HERE"
              title={
                <>
                  Welcome to <em>KAONARY!</em>
                </>
              }
              message="Let's build a stronger you."
            />

            <p className="muted wide">
              A simple space to track your food, understand your nutrition, and stay consistent with
              your goals.
            </p>

            <div className="feature-pills">
              <span>
                <Activity size={15} /> Daily insights
              </span>
              <span>
                <Target size={15} /> Personal goals
              </span>
              <span>
                <LockKeyhole size={15} /> Private by design
              </span>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <p className="eyebrow">LET'S GET TO KNOW YOU</p>

            <h1>
              Your starting <em>point.</em>
            </h1>

            <p className="muted">These details help estimate your daily calorie needs.</p>

            <div className="field-grid">
              <Field
                label="Name"
                value={profile.name}
                onChange={(v) => onChange({ name: v.slice(0, 40) })}
                placeholder="e.g. Alex"
              />

              <Dropdown
                label="Gender"
                value={profile.gender}
                onChange={(value) => onChange({ gender: value as Profile['gender'] })}
                options={[
                  { label: 'Male', value: 'Male' },
                  { label: 'Female', value: 'Female' },
                ]}
              />

              <Field
                label="Age"
                value={profile.age}
                onChange={(v) => onChange({ age: v })}
                placeholder="e.g. 28"
                type="number"
              />

              <Field
                label="Height in cm"
                value={profile.height}
                onChange={(v) => onChange({ height: v })}
                placeholder="e.g. 165"
                type="number"
              />

              <Field
                label="Current weight (kg)"
                value={String(profile.weight)}
                onChange={(v) => onChange({ weight: safeNumber(v, 1, 500) })}
                type="number"
              />

              <Field
                label="Goal weight (kg)"
                value={String(profile.goalWeight)}
                onChange={(v) => onChange({ goalWeight: safeNumber(v, 1, 500) })}
                type="number"
              />

              <Dropdown
                label="Activity level"
                value={profile.activityLevel}
                onChange={(value) => onChange({ activityLevel: value as Profile['activityLevel'] })}
                options={activityOptions}
              />
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <p className="eyebrow">WHAT ARE YOU WORKING TOWARD?</p>

            <h1>
              Choose your <em>goal.</em>
            </h1>

            <p className="muted">You can change this anytime.</p>

            <div className="goal-options">
              {(['Build muscle', 'Lose weight', 'Maintain weight'] as const).map((g, i) => (
                <button
                  key={g}
                  className={goal === g ? 'goal-option chosen' : 'goal-option'}
                  onClick={() => {
                    setGoal(g);
                    onChange({ goal: g });
                  }}
                >
                  <span className="goal-icon">{i === 0 ? '↗' : i === 1 ? '↓' : '≈'}</span>

                  <span>
                    <b>{g}</b>
                    <small>
                      {i === 0
                        ? 'Build strength and muscle mass'
                        : i === 1
                          ? 'Create a steady calorie deficit'
                          : 'Keep your weight consistent'}
                    </small>
                  </span>

                  {goal === g && <Check size={18} />}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <p className="eyebrow">YOUR DAILY TARGETS</p>

            <h1>
              Make it <em>yours.</em>
            </h1>

            <p className="muted">
              Your suggested target is calculated from your body stats, activity level, and goal.
              You can still adjust it manually.
            </p>

            <div className={`calorie-suggestion${isSuggestionApplied ? ' is-applied' : ''}`}>
              <div className="calorie-suggestion-info">
                <span>ESTIMATED DAILY CALORIES</span>
                <strong>
                  {suggestedCalories !== null
                    ? `${fmt(suggestedCalories)} kcal`
                    : 'Complete your profile'}
                </strong>
                {isSuggestionApplied && (
                  <small className="calorie-suggestion-success">
                    <Check size={13} /> Suggested target applied
                  </small>
                )}
              </div>

              <button
                type="button"
                className={`calorie-suggestion-button${isSuggestionApplied ? ' is-applied' : ''}`}
                disabled={suggestedCalories === null || isSuggestionApplied}
                onClick={applySuggestedCalories}
              >
                {isSuggestionApplied ? (
                  <>
                    <Check size={15} /> Applied
                  </>
                ) : (
                  'Use suggested'
                )}
              </button>
            </div>

            <div className="field-grid">
              <Field
                label="Calories (kcal)"
                value={String(profile.calories)}
                onChange={(v) => {
                  setAppliedSuggestion(null);
                  onChange({ calories: Math.round(safeNumber(v, 500, 10000)) });
                }}
                type="number"
                allowDecimal={false}
              />

              <Field
                label="Protein (g)"
                value={String(profile.protein)}
                onChange={(v) => onChange({ protein: safeNumber(v, 0, 1000) })}
                type="number"
              />

              <Field
                label="Carbs (g)"
                value={String(profile.carbs)}
                onChange={(v) => onChange({ carbs: safeNumber(v, 0, 1000) })}
                type="number"
              />

              <Field
                label="Fat (g)"
                value={String(profile.fat)}
                onChange={(v) => onChange({ fat: safeNumber(v, 0, 1000) })}
                type="number"
              />
            </div>

            <p className="hint">
              Estimates use the Mifflin-St Jeor equation and are starting points, not medical or
              dietetic advice.
            </p>
          </>
        )}

        {step === 4 && (
          <>
            <PageHeader
              page="onboarding-success"
              eyebrow="YOU'RE ALL SET"
              title={
                <>
                  Let's make every <em>meal count.</em>
                </>
              }
              message="You got this, bro!"
            />

            <p className="muted wide">
              Your Kaonary space is ready. Your food diary and progress are stored locally on this
              device.
            </p>

            <div className="ready-summary">
              <div>
                <span>DAILY CALORIES</span>
                <b>{fmt(profile.calories)} kcal</b>
              </div>

              <div>
                <span>PROTEIN GOAL</span>
                <b>{fmt(profile.protein)} g</b>
              </div>

              <div>
                <span>WEIGHT GOAL</span>
                <b>{profile.goalWeight} kg</b>
              </div>
            </div>
          </>
        )}

        {validation && (
          <p className="validation-message" role="alert">
            {validation}
          </p>
        )}

        <div className="step-dots">
          {[0, 1, 2, 3, 4].map((i) => (
            <i key={i} className={i <= step ? 'done' : ''} />
          ))}
        </div>
      </div>

      <div className="onboard-footer">
        {step > 0 && (
          <button
            className="secondary"
            onClick={() => {
              setValidation('');
              setStep((s) => s - 1);
            }}
          >
            <ArrowLeft size={16} /> Back
          </button>
        )}

        <button className="primary" onClick={step === 4 ? onFinish : next}>
          {step === 4 ? 'Go to my dashboard' : 'Continue'}
          {step !== 4 && <ArrowRight size={16} />}
        </button>
      </div>
    </div>
  );
}
