import Container from '@/components/Container';
import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

interface CaloricIntakeData {
  calories: number;
  mealsLogged?: number;
  streak?: number;
  healthyCount?: number;
  unhealthyCount?: number;
  mixedCount?: number;
  borderlineCount?: number;
  mealAnalysis?: any[];
}

interface CaloricIntakeCardProps {
  data: CaloricIntakeData;
}

function getOverallCategory(data: CaloricIntakeData) {
  // If we have actual meal analysis data, use it to calculate the overall category
  if (data.mealAnalysis && data.mealAnalysis.length > 0) {
    const categoryCounts = {
      healthy: 0,
      unhealthy: 0,
      mixed: 0,
      borderline: 0
    };

    // Count categories from actual meal analysis
    data.mealAnalysis.forEach((meal: any) => {
      const category = meal.analysis?.category || meal.analysis?.overall_choice || meal.category;
      if (category) {
        const lowerCategory = category.toLowerCase();
        if (lowerCategory.includes('healthy')) categoryCounts.healthy++;
        else if (lowerCategory.includes('unhealthy')) categoryCounts.unhealthy++;
        else if (lowerCategory.includes('mixed')) categoryCounts.mixed++;
        else if (lowerCategory.includes('borderline')) categoryCounts.borderline++;
        else categoryCounts.healthy++; // Default to healthy if unknown
      }
    });

    // Find the category with the highest count
    const categories = [
      { key: 'healthy', label: '🥦 Healthy', count: categoryCounts.healthy, bg: '#D4F5E9' },
      { key: 'unhealthy', label: '🍔 Unhealthy', count: categoryCounts.unhealthy, bg: '#FFE5E5' },
      { key: 'mixed', label: '🍲 Mixed', count: categoryCounts.mixed, bg: '#FFF7D6' },
      { key: 'borderline', label: '⚖️ Borderline', count: categoryCounts.borderline, bg: '#E5E5FF' },
    ];

    // Sort by count desc
    categories.sort((a, b) => b.count - a.count);
    
    // Return the category with the highest count, or healthy if all are zero
    const overall = categories.find(cat => cat.count > 0) || categories[0];
    return overall;
  }

  // Fallback to hardcoded values if no meal analysis data
  const categories = [
    { key: 'healthy', label: '🥦 Healthy', count: data.healthyCount ?? 0, bg: '#D4F5E9' },
    { key: 'unhealthy', label: '🍔 Unhealthy', count: data.unhealthyCount ?? 0, bg: '#FFE5E5' },
    { key: 'mixed', label: '🍲 Mixed', count: data.mixedCount ?? 0, bg: '#FFF7D6' },
    { key: 'borderline', label: '⚖️ Borderline', count: data.borderlineCount ?? 0, bg: '#E5E5FF' },
  ];
  categories.sort((a, b) => b.count - a.count);
  const overall = categories.find(cat => cat.count > 0) || categories[0];
  return overall;
}

const CaloricIntakeCard: React.FC<CaloricIntakeCardProps> = ({ data }) => {
  const radius = 40;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  const progressPercentage = 100; // Show full ring or use a placeholder
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (progressPercentage / 100) * circumference;

  // Outer circle progress (85% completed)
  const outerRadius = 50;
  const outerCircumference = 2 * Math.PI * outerRadius;
  const outerProgressPercentage = 85;
  const outerStrokeDasharray = outerCircumference;
  const outerStrokeDashoffset = outerCircumference - (outerProgressPercentage / 100) * outerCircumference;

  const overallCategory = getOverallCategory(data);

  // Calculate font size based on the number of digits
  const calorieFontSize = data.calories.toString().length > 4 ? 24 : 32;

  return (
    <Container style={styles.caloriesCard}>
      <View style={styles.caloriesRow}>
        {/* Left: Info */}
        <View style={styles.caloriesInfoCol}>
          <Text style={styles.nutritionLabel}>Calories Intake</Text>
          {/* Meals Logged - icon left, number and caption right */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 8 }}>
            <MaterialIcons name="restaurant" size={24} color="#2A9D8F" style={{ marginRight: 10 }} />
            <View>
              <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#524500', marginTop: 2 }}>
                {data.mealsLogged ?? 0}
              </Text>
              <Text style={{ fontSize: 13, color: '#888', marginTop: -2 }}>
                {(data.mealsLogged ?? 0) === 1 ? 'meal today' : 'meals today'}
              </Text>
            </View>
          </View>

          {/* Overall Category Row */}
          <Text style={{ fontSize: 15, color: '#524500', fontWeight: '600', marginBottom: 4, marginTop: 8 }}>
            Today's overall choice:
          </Text>
          <View style={{ flexDirection: 'row', marginBottom: 8 }}>
            {(data.mealsLogged ?? 0) > 0 ? (
              <View style={[styles.foodChip, { backgroundColor: overallCategory.bg }]}> 
                <Text style={styles.foodChipText}>{overallCategory.label}</Text>
              </View>
            ) : (
              <View style={[styles.foodChip, { backgroundColor: '#F0F0F0' }]}> 
                <Text style={[styles.foodChipText, { color: '#999' }]}>No meals logged yet</Text>
              </View>
            )}
          </View>
        </View>
        {/* Right: Progress Rings */}
        <View style={styles.calorieCircleContainer}>
          {/* Single progress ring (like NutritionCard) */}
          <Svg width={140} height={140} style={styles.svgContainer}>
            {/* Background ring (light gray) */}
            <Circle
              cx={70}
              cy={70}
              r={60}
              stroke="#F0F0F0"
              strokeWidth={strokeWidth}
              fill="transparent"
            />
            {/* Progress ring (teal accent) */}
            <Circle
              cx={70}
              cy={70}
              r={60}
              stroke="#2A9D8F"
              strokeWidth={strokeWidth}
              fill="transparent"
              strokeDasharray={2 * Math.PI * 60}
              strokeDashoffset={2 * Math.PI * 60 - (data.calories / 2000) * (2 * Math.PI * 60)}
              strokeLinecap="round"
              transform={`rotate(-90 70 70)`}
            />
          </Svg>
          {/* Inner circle: white, larger */}
          <View style={[styles.innerCircle, { width: 90, height: 90, borderRadius: 45, backgroundColor: '#fff', position: 'absolute', }]}> 
            <Text style={[styles.calorieValue, { fontSize: calorieFontSize, color: '#002B20', textAlign: 'center' }]}>{data.calories}</Text>
            <Text style={[styles.calorieUnit, { fontSize: 16, color: '#002B20', textAlign: 'center', marginTop: -4 }]}>kCal</Text>
          </View>
        </View>
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  caloriesCard: {
    marginBottom: 8,
    backgroundColor: '#FFFEFD',
    borderColor: "#F2F2F2",
    borderWidth: 1,
    borderRadius: 16,
  },
  caloriesRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 8, 
    paddingHorizontal: 12, 
    paddingTop: 10 
  },
  nutritionLabel: { 
    fontSize: 16, 
    fontWeight: '700', 
    color: '#524500' 
  },
  caloriesInfoCol: {
    flex: 1,
    justifyContent: 'center',
    paddingLeft: 4,
  },
  caloriesInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  caloriesIcon: {
    marginRight: 8,
  },
  caloriesInfoLabel: {
    color: '#524500',
    fontSize: 14,
    fontWeight: '400',
  },
  caloriesInfoValue: {
    color: '#524500',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 0,
  },
  calorieCircleContainer: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  outerSvgContainer: {
    position: 'absolute',
  },
  whiteSvgContainer: {
    position: 'absolute',
  },
  svgContainer: {
    position: 'absolute',
  },
  innerCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  calorieValue: { 
    fontSize: 24, 
    fontWeight: '700', 
    color: '#FFFFFF' 
  },
  calorieUnit: { 
    fontSize: 14, 
    color: '#FFFFFF', 
    fontWeight: '500' 
  },
  foodChip: {
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginHorizontal: 2,
  },
  foodChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
});

export default CaloricIntakeCard; 