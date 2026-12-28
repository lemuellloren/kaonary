export type ActivityLevel =
  'Sedentary' | 'Lightly active' | 'Moderately active' | 'Very active' | 'Extra active';

export type Profile = {
  name: string;
  gender?: 'Male' | 'Female';
  age: string;
  dateOfBirth?: string;
  height: string;
  weight: number;
  goalWeight: number;
  goal: 'Build muscle' | 'Lose weight' | 'Maintain weight';
  activityLevel: ActivityLevel;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};
