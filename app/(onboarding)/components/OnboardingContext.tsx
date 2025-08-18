import React, { createContext, useContext, useState, ReactNode } from 'react';

interface OnboardingData {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  gender: string;
  day: number;
  month: number;
  year: number;
  age: number;
  height_ft: string;
  height_inches: string;
  height_cm: string;
  weight_kg: string;
  weight_lb: string;
  activitylevel: string;
  nutrition_goal: string;
  custom_goal: string;
  custom_note: string;
  MedicationTracking: string;
  onboardingChoice: 'form' | 'llm-chat' | null;
  setFirstName: (name: string) => void;
  setLastName: (name: string) => void;
  setPhoneNumber: (phone: string) => void;
  setGender: (gender: string) => void;
  setDay: (day: number) => void;
  setMonth: (month: number) => void;
  setYear: (year: number) => void;
  setAge: (age: number) => void;
  setHeightFt: (ft: string) => void;
  setHeightInches: (inches: string) => void;
  setHeightCm: (cm: string) => void;
  setWeightKg: (kg: string) => void;
  setWeightLb: (lb: string) => void;
  setActivityLevel: (level: string) => void;
  setNutritionGoal: (goal: string) => void;
  setCustomGoal: (goal: string) => void;
  setCustomNote: (note: string) => void;
  setMedicationTracking: (val: string) => void;
  setOnboardingChoice: (choice: 'form' | 'llm-chat' | null) => void;
}

const OnboardingContext = createContext<OnboardingData | undefined>(undefined);

export const useOnboarding = () => {
  const context = useContext(OnboardingContext);
  if (!context) {
    throw new Error('useOnboarding must be used within an OnboardingProvider');
  }
  return context;
};

export const OnboardingProvider = ({ children }: { children: ReactNode }) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [gender, setGender] = useState('');
  const [day, setDay] = useState(1);
  const [month, setMonth] = useState(0);
  const [year, setYear] = useState(1970);
  const [age, setAge] = useState(0);
  const [height_ft, setHeightFt] = useState('');
  const [height_inches, setHeightInches] = useState('');
  const [height_cm, setHeightCm] = useState('');
  const [weight_kg, setWeightKg] = useState('');
  const [weight_lb, setWeightLb] = useState('');
  const [activitylevel, setActivityLevel] = useState('');
  const [nutrition_goal, setNutritionGoal] = useState('');
  const [custom_goal, setCustomGoal] = useState('');
  const [custom_note, setCustomNote] = useState('');
  const [MedicationTracking, setMedicationTracking] = useState('');
  const [onboardingChoice, setOnboardingChoice] = useState<'form' | 'llm-chat' | null>(null);

  return (
    <OnboardingContext.Provider value={{ firstName, lastName, phoneNumber, gender, day, month, year, age, height_ft, height_inches, height_cm, weight_kg, weight_lb, activitylevel, nutrition_goal, custom_goal, custom_note, MedicationTracking, onboardingChoice, setFirstName, setLastName, setPhoneNumber, setGender, setDay, setMonth, setYear, setAge, setHeightFt, setHeightInches, setHeightCm, setWeightKg, setWeightLb, setActivityLevel, setNutritionGoal, setCustomGoal, setCustomNote, setMedicationTracking, setOnboardingChoice }}>
      {children}
    </OnboardingContext.Provider>
  );
}; 