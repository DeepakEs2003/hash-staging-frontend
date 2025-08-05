import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Markdown from 'react-native-markdown-display';

interface ComparisonResultScreenProps {
  result: {
    analysis?: string;
    medication_alert?: string; // Backend sends medication_alert
    medicationAlert?: string; // Fallback for compatibility
    success?: boolean;
    [key: string]: any;
  };
  onBack: () => void;
}

const ComparisonResultScreen: React.FC<ComparisonResultScreenProps> = ({ result, onBack }) => {
  const { analysis } = result;
  // Use medication_alert from backend response, fallback to medicationAlert for compatibility
  const medicationAlert = result.medication_alert || result.medicationAlert;

  // Debug logging
  console.log('🔍 ComparisonResultScreen - Full result object:', JSON.stringify(result, null, 2));
  console.log('🔍 ComparisonResultScreen - medicationAlert value:', medicationAlert);
  console.log('🔍 ComparisonResultScreen - medicationAlert type:', typeof medicationAlert);
  console.log('🔍 ComparisonResultScreen - medicationAlert truthy check:', !!medicationAlert);
  console.log('🔍 ComparisonResultScreen - medication_alert from result:', result.medication_alert);

  const handleBackPress = () => {
    console.log('🔄 ComparisonResultScreen back button pressed');
    // Call parent onBack to close modal and trigger refresh
    if (onBack) {
      console.log('🔄 ComparisonResultScreen - Calling parent onBack to close modal');
      onBack();
    } else {
      console.log('🔄 ComparisonResultScreen - No parent onBack function available');
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
          <Ionicons name="arrow-back" size={26} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Meal Comparison Result</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Analysis Markdown */}
        {analysis && (
          <Markdown style={markdownStyles}>{analysis}</Markdown>
        )}
        {/* Medication Alert Markdown */}
        {medicationAlert && (
          <View style={styles.medicationBox}>
            <Markdown style={markdownStyles}>{medicationAlert}</Markdown>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F6EF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 16,
    backgroundColor: '#FFF6ED',
    borderBottomWidth: 1,
    borderBottomColor: '#FFE0C7',
    marginBottom: 8,
  },
  backButton: {
    marginRight: 10,
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FE3301',
  },
  scrollContent: {
    padding: 22,
    paddingBottom: 100, // Increased padding to avoid bottom tab footer
  },
  sectionLabel: {
    fontWeight: '700',
    color: '#FE3301',
    fontSize: 16,
    marginBottom: 8,
  },
  medicationBox: {
    backgroundColor: '#FFD2C2',
    borderRadius: 14,
    padding: 16,
    marginBottom: 18,
    shadowColor: '#FE3301',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
});

const markdownStyles: any = {
  body: {
    color: '#222',
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 12,
  },
  strong: {
    color: '#FE3301',
    fontWeight: '700',
  },
  heading1: {
    color: '#FE3301',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  heading2: {
    color: '#524500',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  bullet_list: {
    marginBottom: 8,
    paddingLeft: 16,
  },
  list_item: {
    fontSize: 16,
    color: '#222',
    marginBottom: 4,
  },
  blockquote: {
    backgroundColor: '#FFF3E0',
    borderLeftWidth: 4,
    borderLeftColor: '#FE3301',
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
  },
  code_inline: {
    backgroundColor: '#eee',
    borderRadius: 4,
    paddingHorizontal: 4,
    fontFamily: 'monospace',
  },
};

export default ComparisonResultScreen; 