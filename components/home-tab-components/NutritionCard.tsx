import Container from '@/components/Container';
import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

interface NutritionData {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  fiber: number;
  sugar: number;
  mealsLogged?: number;
  mealsGoal?: number;
  streak?: number;
}

interface NutritionCardProps {
  nutrition: NutritionData;
}

const NutritionCard: React.FC<NutritionCardProps> = ({ nutrition }) => {
  const radius = 40;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  const progressPercentage = (nutrition.calories / 1770) * 100; // Using default goal of 1770
  const strokeDasharray = circumference;
  const strokeDashoffset = circumference - (progressPercentage / 100) * circumference;
  
  // Determine correct pluralization for streak (day/days)
  const streak = nutrition.streak ?? 0;
  
  // Outer circle progress (85% completed)
  const outerRadius = 50;
  const outerCircumference = 2 * Math.PI * outerRadius;
  const outerProgressPercentage = 85;
  const outerStrokeDasharray = outerCircumference;
  const outerStrokeDashoffset = outerCircumference - (outerProgressPercentage / 100) * outerCircumference;

  // Calculate font size based on the number of digits
  const calorieFontSize = nutrition.calories.toString().length > 4 ? 24 : 32;

  return (
    <View style={styles.nutritionContainer}>
      {/* Caloric Intake Container */}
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
                  {nutrition.mealsLogged ?? 3}
                </Text>
                <Text style={{ fontSize: 13, color: '#888', marginTop: -2 }}>
                  meals today
                </Text>
              </View>
            </View>
            {/* Streak */}
            <View style={styles.caloriesInfoRow}>
              <MaterialIcons name="whatshot" size={20} color="#2A9D8F" style={styles.caloriesIcon} />
              <View>
                <Text style={styles.caloriesInfoLabel}>Streak</Text>
                <Text style={styles.caloriesInfoValue}>{`${streak} ${streak === 1 ? 'day' : 'days'}`}</Text>
              </View>
            </View>
          </View>
          {/* Right: Progress Ring for kCal (like protein) */}
          <View style={styles.calorieCircleContainer}>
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
              {/* Progress ring (accent color) */}
              <Circle
                cx={70}
                cy={70}
                r={60}
                stroke="#2A9D8F"
                strokeWidth={strokeWidth}
                fill="transparent"
                strokeDasharray={2 * Math.PI * 60}
                strokeDashoffset={2 * Math.PI * 60 - (progressPercentage / 100) * circumference}
                strokeLinecap="round"
                transform={`rotate(-90 70 70)`}
              />
            </Svg>
            {/* Inner circle: white, larger */}
            <View style={[styles.innerCircle, { width: 90, height: 90, borderRadius: 45, backgroundColor: '#fff', position: 'absolute', top: 25, left: 25 }]}> 
              <Text style={[styles.calorieValue, { fontSize: calorieFontSize }]}>{nutrition.calories}</Text>
              <Text style={[styles.calorieUnit, { fontSize: 18 }]}>kCal</Text>
            </View>
          </View>
        </View>
      </Container>

      {/* Macros Container */}
      <View style={styles.macrosCard}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 8, gap: 8 }}
          style={{ marginTop: 8 }}
        >
          {/* Protein Card */}
          <View style={styles.macroCard}>
            <View style={styles.macroProgressContainer}>
              <Svg width={80} height={80} style={styles.macroSvgContainer}>
                {/* Background circle */}
                <Circle
                  cx={40}
                  cy={40}
                  r={30}
                  stroke="#F0F0F0"
                  strokeWidth={6}
                  fill="transparent"
                />
                {/* Progress circle */}
                <Circle
                  cx={40}
                  cy={40}
                  r={30}
                  stroke="#2A9D8F"
                  strokeWidth={6}
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 30}
                  strokeDashoffset={2 * Math.PI * 30 - (nutrition.protein / 60) * (2 * Math.PI * 30)}
                  strokeLinecap="round"
                  transform={`rotate(-90 40 40)`}
                />
              </Svg>
              <View style={styles.macroIconContainer}>
                <MaterialIcons name="egg" size={20} color="#2A9D8F" />
              </View>
            </View>
            <Text style={styles.macroCardLabel}>Protein</Text>
            <View style={styles.macroValueRow}>
              <Text style={styles.macroCardValue}>
                {nutrition.protein}g
              </Text>
            </View>
          </View>

          {/* Carbs Card */}
          <View style={styles.macroCard}>
            <View style={styles.macroProgressContainer}>
              <Svg width={80} height={80} style={styles.macroSvgContainer}>
                {/* Background circle */}
                <Circle
                  cx={40}
                  cy={40}
                  r={30}
                  stroke="#F0F0F0"
                  strokeWidth={6}
                  fill="transparent"
                />
                {/* Progress circle */}
                <Circle
                  cx={40}
                  cy={40}
                  r={30}
                  stroke="#2A9D8F"
                  strokeWidth={6}
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 30}
                  strokeDashoffset={2 * Math.PI * 30 - (nutrition.carbs / 645) * (2 * Math.PI * 30)}
                  strokeLinecap="round"
                  transform={`rotate(-90 40 40)`}
                />
              </Svg>
              <View style={styles.macroIconContainer}>
                <MaterialIcons name="eco" size={20} color="#2A9D8F" />
              </View>
            </View>
            <Text style={styles.macroCardLabel}>Carbs</Text>
            <View style={styles.macroValueRow}>
              <Text style={styles.macroCardValue}>
                {nutrition.carbs}g
              </Text>
            </View>
          </View>

          {/* Fats Card */}
          <View style={styles.macroCard}>
            <View style={styles.macroProgressContainer}>
              <Svg width={80} height={80} style={styles.macroSvgContainer}>
                {/* Background circle */}
                <Circle
                  cx={40}
                  cy={40}
                  r={30}
                  stroke="#F0F0F0"
                  strokeWidth={6}
                  fill="transparent"
                />
                {/* Progress circle */}
                <Circle
                  cx={40}
                  cy={40}
                  r={30}
                  stroke="#2A9D8F"
                  strokeWidth={6}
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 30}
                  strokeDashoffset={2 * Math.PI * 30 - (nutrition.fats / 45) * (2 * Math.PI * 30)}
                  strokeLinecap="round"
                  transform={`rotate(-90 40 40)`}
                />
              </Svg>
              <View style={styles.macroIconContainer}>
                <MaterialIcons name="water-drop" size={20} color="#2A9D8F" />
              </View>
            </View>
            <Text style={styles.macroCardLabel}>Fats</Text>
            <View style={styles.macroValueRow}>
              <Text style={styles.macroCardValue}>
                {nutrition.fats}g
              </Text>
            </View>
          </View>

          {/* Fiber Card */}
          <View style={styles.macroCard}>
            <View style={styles.macroProgressContainer}>
              <Svg width={80} height={80} style={styles.macroSvgContainer}>
                {/* Background circle */}
                <Circle
                  cx={40}
                  cy={40}
                  r={30}
                  stroke="#F0F0F0"
                  strokeWidth={6}
                  fill="transparent"
                />
                {/* Progress circle */}
                <Circle
                  cx={40}
                  cy={40}
                  r={30}
                  stroke="#2A9D8F"
                  strokeWidth={6}
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 30}
                  strokeDashoffset={2 * Math.PI * 30 - (nutrition.fiber / 30) * (2 * Math.PI * 30)}
                  strokeLinecap="round"
                  transform={`rotate(-90 40 40)`}
                />
              </Svg>
              <View style={styles.macroIconContainer}>
                <MaterialIcons name="grass" size={20} color="#2A9D8F" />
              </View>
            </View>
            <Text style={styles.macroCardLabel}>Fiber</Text>
            <View style={styles.macroValueRow}>
              <Text style={styles.macroCardValue}>
                {nutrition.fiber}g
              </Text>
            </View>
          </View>

          {/* Sugar Card */}
          <View style={styles.macroCard}>
            <View style={styles.macroProgressContainer}>
              <Svg width={80} height={80} style={styles.macroSvgContainer}>
                {/* Background circle */}
                <Circle
                  cx={40}
                  cy={40}
                  r={30}
                  stroke="#F0F0F0"
                  strokeWidth={6}
                  fill="transparent"
                />
                {/* Progress circle */}
                <Circle
                  cx={40}
                  cy={40}
                  r={30}
                  stroke="#2A9D8F"
                  strokeWidth={6}
                  fill="transparent"
                  strokeDasharray={2 * Math.PI * 30}
                  strokeDashoffset={2 * Math.PI * 30 - (nutrition.sugar / 50) * (2 * Math.PI * 30)}
                  strokeLinecap="round"
                  transform={`rotate(-90 40 40)`}
                />
              </Svg>
              <View style={styles.macroIconContainer}>
                <MaterialIcons name="icecream" size={20} color="#2A9D8F" />
              </View>
            </View>
            <Text style={styles.macroCardLabel}>Sugar</Text>
            <View style={styles.macroValueRow}>
              <Text style={styles.macroCardValue}>
                {nutrition.sugar}g
              </Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  nutritionContainer: {
    flexDirection: 'column',
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#FFFEFD',
    
  },
  caloriesCard: {
    marginBottom: 8,
    borderColor: "#F2F2F2",
    borderWidth: 1,
    borderRadius: 16,
  },
  macrosCard: {
    marginTop: 8,
  },
  caloriesRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 8, 
    paddingHorizontal: 12, 
    paddingTop: 10 
  },
  nutritionLabel: { 
    fontSize: 15, 
    fontWeight: '600', 
    color: '#524500' 
  },
  nutritionSubLabel: { 
    fontSize: 13, 
    color: '#7D7562', 
    marginTop: 2 
  },
  calorieCircleContainer: {
    width: 140,
    height: 140,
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
    width: 70,
    height: 70,
    borderRadius: 35,
    // backgroundColor: '#5C6FFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calorieValue: { 
    fontSize: 24, 
    fontWeight: '700', 
    color: '#002B20' 
  },
  calorieUnit: { 
    fontSize: 14, 
    color: '#002B20', 
    fontWeight: '500' 
  },
  macrosRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    marginTop: 8, 
    paddingHorizontal: 8 
  },
  macrosRowScrollable: {
    flexDirection: 'row',
    marginTop: 8,
    paddingHorizontal: 8,
    // Optionally, add horizontal scroll if needed for 5 cards
  },
  macroBox: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#F8F6F0',
    borderRadius: 12,
    marginHorizontal: 4,
    paddingVertical: 10,
    paddingHorizontal: 2,
  },
  macroLabel: { 
    fontSize: 13, 
    color: '#888', 
    marginTop: 2 
  },
  macroValue: { 
    fontSize: 14, 
    fontWeight: '600', 
    color: '#222', 
    marginTop: 2 
  },
  macroIcon: {
    width: 24,
    height: 24,
    marginBottom: 2,
    resizeMode: 'contain',
  },
  macroCard: {
    width: 130, // Fixed width for better horizontal scroll appearance
    alignItems: 'center',
    backgroundColor: '#FFFEFD', // White background for each card
    borderColor: "#F2F2F2",
    borderWidth: 1,
    borderRadius: 12,
    marginHorizontal: 4,
    paddingVertical: 16,
    paddingHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  macroProgressContainer: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  macroSvgContainer: {
    position: 'absolute',
  },
  macroIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  macroCardLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#524500',
    marginBottom: 8,
    textAlign: 'center',
  },
  macroValueRow: {
    flexDirection: 'row',
    justifyContent: 'center', // Center horizontally
    alignItems: 'center',     // Center vertically
    width: '100%',
    paddingHorizontal: 4,
  },
  macroCardValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#524500',
  },
  macroCardPercent: {
    fontSize: 14,
    fontWeight: '600',
    color: '#222',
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
  calorieInnerCircle: {
    position: 'absolute',
    left: 20,
    top: 20,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4B6CFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calorieInnerValue: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
  },
  calorieInnerUnit: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    marginTop: -2,
  },
});

export default NutritionCard; 