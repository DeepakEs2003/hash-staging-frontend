export type HealthCategory = 'Clearly Healthy' | 'Borderline' | 'Mixed' | 'Clearly Unhealthy' | 'Unknown';

export interface Medication {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  timeOfDay: string[];
  notes?: string;
}

export interface MedicationInteraction {
  medicationName: string;
  warning: string;
  severity: 'low' | 'medium' | 'high';
}

export interface AnalysisResult {
  id: string;
  imageUri: string;
  items: string[];
  dishName?: string;
  description: string;
  category: HealthCategory;
  confidence: number;
  timestamp: number;
  medications?: string[];
  interactions?: MedicationInteraction[];
  medicationAlerts?: string[];
  processingLevel?: string;
  fullResponse?: string;
  rawApiResponse?: string;
  caloricContent?: string;
  itemsIdentified?: string;
  macronutrients?: string;
  nutritionalProfile?: string;
  healthImplications?: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fats?: number;
  fiber?: number;
  sugar?: number;
  vitaminA?: number;
  vitaminC?: number;
  vitaminD?: number;
  vitaminE?: number;
  vitaminK?: number;
  vitaminB1?: number;
  vitaminB2?: number;
  vitaminB3?: number;
  vitaminB6?: number;
  vitaminB12?: number;
  folate?: number;
  calcium?: number;
  iron?: number;
  magnesium?: number;
  phosphorus?: number;
  potassium?: number;
  sodium?: number;
  zinc?: number;
  copper?: number;
  manganese?: number;
  selenium?: number;
}

export interface ApiResponse {
  category: string;
  confidence: number;
  analysis: string;
  medicationAlerts?: string[];
  processingLevel?: string;
  caloricContent?: string;
  itemsIdentified?: string;
  macronutrients?: string;
  nutritionalProfile?: string;
  healthImplications?: string;
  rawResponse?: string;
  protein?: number;
  carbs?: number;
  fats?: number;
  fiber?: number;
  sugar?: number;
  calories?: number;
  vitaminA?: number;
  vitaminC?: number;
  vitaminD?: number;
  vitaminE?: number;
  vitaminK?: number;
  vitaminB1?: number;
  vitaminB2?: number;
  vitaminB3?: number;
  vitaminB6?: number;
  vitaminB12?: number;
  folate?: number;
  calcium?: number;
  iron?: number;
  magnesium?: number;
  phosphorus?: number;
  potassium?: number;
  sodium?: number;
  zinc?: number;
  copper?: number;
  manganese?: number;
  selenium?: number;
}

// Before/After analysis history type
export interface BeforeAfterHistory {
  id: string;
  user_id: string;
  before_image_uri: string;
  after_image_uri: string;
  dish_name?: string;
  category?: string;
  confidence?: number;
  description?: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fats?: number;
  fiber?: number;
  items_identified?: string[];
  nutritional_profile?: string;
  caloric_content?: string;
  macronutrients?: string;
  processing_level?: string;
  health_implications?: string;
  medication_alerts?: string[];
  medication_tab?: string;
  created_at?: string;
}