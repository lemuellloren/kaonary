import { useState } from 'react';
import { Activity, ArrowLeft, ArrowRight, Check, LockKeyhole, Target } from 'lucide-react';
import type { Profile } from '../../types/profile';
import { safeNumber, fmt } from '../../utils/number';
import { Field } from '../../components/ui/Field';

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
  const next = () => {
    if (step === 1) {
      if (
        !profile.name.trim() ||
        !profile.weight ||
        profile.weight <= 0 ||
        !profile.goalWeight ||
        profile.goalWeight <= 0
      ) {
        setValidation('Please complete your name, current weight, and goal weight.');
        return;
      }
    }
    if (step === 3) {
      if (profile.calories < 500 || profile.protein < 0 || profile.carbs < 0 || profile.fat < 0) {
        setValidation('Please enter valid daily nutrition targets.');
        return;
      }
    }
    setValidation('');
    setStep((s) => Math.min(4, s + 1));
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
        <div className="step-dots">
          {[0, 1, 2, 3, 4].map((i) => (
            <i key={i} className={i <= step ? 'done' : ''} />
          ))}
        </div>
        {step === 0 && (
          <>
            <div className="welcome-symbol">
              <img src="/favicon.svg" alt="Kaonary" />
            </div>
            <p className="eyebrow">EAT SMART. TRACK BETTER.</p>
            <h1>
              Build better habits.
              <br />
              <em>One meal at a time.</em>
            </h1>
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
            <p className="muted">
              These details help personalize your targets. Age and height are optional.
            </p>
            <div className="field-grid">
              <Field
                label="Name"
                value={profile.name}
                onChange={(v) => onChange({ name: v.slice(0, 40) })}
                placeholder="e.g. Alex"
              />
              <label className="field">
                <span>Gender</span>
                <select
                  value={profile.gender}
                  onChange={(e) => onChange({ gender: e.target.value as Profile['gender'] })}
                >
                  <option>Male</option>
                  <option>Female</option>
                </select>
              </label>
              <Field
                label="Age (optional)"
                value={profile.age}
                onChange={(v) => onChange({ age: v })}
                placeholder="e.g. 28"
                type="number"
              />
              <Field
                label="Height in cm (optional)"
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
            <p className="muted">Suggested starting targets. Adjust them to suit your plan.</p>
            <div className="field-grid">
              <Field
                label="Calories (kcal)"
                value={String(profile.calories)}
                onChange={(v) => onChange({ calories: safeNumber(v, 500, 10000) })}
                type="number"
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
            <p className="hint">These are editable estimates, not medical or dietetic advice.</p>
          </>
        )}
        {step === 4 && (
          <>
            <div className="welcome-symbol success">
              <Check size={38} />
            </div>
            <p className="eyebrow">YOU'RE ALL SET</p>
            <h1>
              Let's make every
              <br />
              <em>meal count.</em>
            </h1>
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
          {step === 4 ? 'Go to my dashboard' : 'Continue'} {step !== 4 && <ArrowRight size={16} />}
        </button>
      </div>
    </div>
  );
}
