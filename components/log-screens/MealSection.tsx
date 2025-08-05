import Container from '@/components/Container';
import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface MealSectionProps {
  title: string;
  description: string;
  onAddMeal?: () => void;
}

const MealSection: React.FC<MealSectionProps> = ({ title, description, onAddMeal }) => {
  return (
    <View style={styles.sectionContainer}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Container style={styles.card}>
        <Text style={styles.description}>{description}</Text>
        <View style={styles.divider} />
        {onAddMeal && (
          <TouchableOpacity style={styles.addMealRow} onPress={onAddMeal}>
            <MaterialIcons name="add" size={20} color="#FF5A1F" />
            <Text style={styles.addMealText}>Add Meal</Text>
          </TouchableOpacity>
        )}
      </Container>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionContainer: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#524500',
    marginBottom: 4,
    marginLeft: 4,
  },
  card: {
    paddingVertical: 16,
    paddingHorizontal: 12,
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 4,
  },
  description: {
    color: '#7D7562',
    fontSize: 15,
    marginBottom: 12,
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: '#F0ECE6',
    marginHorizontal: 0,
    marginBottom: 4,
  },
  addMealRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  addMealText: {
    color: '#FF5A1F',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 6,
  },
});

export default MealSection; 