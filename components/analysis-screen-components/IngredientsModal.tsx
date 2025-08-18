import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  Modal, 
  ScrollView, 
  TextInput, 
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Keyboard
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { compressImageIfTooLarge } from '../imageUtils';

interface IngredientsModalProps {
  visible: boolean;
  onClose: () => void;
  itemsIdentified: string;
  imageUri: string;
  dishName: string;
  analysisResult: any;
  onIngredientsUpdate: (newAnalysisResult: any) => void;
}

const COLORS = {
  text: '#222',
  textSecondary: '#666',
  primary: '#FF5A1F',
  danger: '#FF5A5F',
  healthy: '#1DB954',
};

// Function to parse items identified into ingredients list
const parseItemsIdentified = (text: string): string[] => {
  if (!text) return [];
  
  // Try to extract ingredients from markdown or plain text
  // Remove markdown formatting
  const cleanText = text.replace(/\*\*/g, '').replace(/\*/g, '').replace(/`/g, '');
  
  // Split by common delimiters
  const ingredients = cleanText
    .split(/[,•\n\-]/)
    .map(item => item.trim())
    .filter(item => item.length > 0 && item !== '•' && item !== '-')
    .filter(item => !item.toLowerCase().includes('calories') && !item.toLowerCase().includes('protein'))
    .slice(0, 10); // Limit to 10 ingredients
  
  return ingredients;
};

const IngredientsModal: React.FC<IngredientsModalProps> = ({
  visible,
  onClose,
  itemsIdentified,
  imageUri,
  dishName,
  analysisResult,
  onIngredientsUpdate
}) => {
  const [allIngredients, setAllIngredients] = useState<string[]>([]);
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [originalIngredients, setOriginalIngredients] = useState<string[]>([]);
  const [customIngredient, setCustomIngredient] = useState('');
  const [isAnalyzingIngredients, setIsAnalyzingIngredients] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  // Initialize ingredients when modal opens
  useEffect(() => {
    if (visible) {
      const ingredients = parseItemsIdentified(itemsIdentified);
      setAllIngredients(ingredients);
      setSelectedIngredients(ingredients); // Initially all selected
      setOriginalIngredients(ingredients); // Store original state
      setCustomIngredient('');
      setHasChanges(false);
    }
  }, [visible, itemsIdentified]);

  // Check for changes whenever ingredients change
  useEffect(() => {
    if (visible) {
      const hasIngredientChanges = JSON.stringify(selectedIngredients.sort()) !== JSON.stringify(originalIngredients.sort());
      setHasChanges(hasIngredientChanges);
    }
  }, [selectedIngredients, originalIngredients, visible]);

  // Function to handle ingredient selection
  const toggleIngredient = (ingredient: string) => {
    setSelectedIngredients(prev => 
      prev.includes(ingredient) 
        ? prev.filter(item => item !== ingredient)
        : [...prev, ingredient]
    );
  };

  // Function to add custom ingredient
  const addCustomIngredient = () => {
    if (customIngredient.trim() && !allIngredients.includes(customIngredient.trim())) {
      const newIngredient = customIngredient.trim();
      setAllIngredients(prev => [...prev, newIngredient]);
      setSelectedIngredients(prev => [...prev, newIngredient]);
      setCustomIngredient('');
      Keyboard.dismiss(); // Dismiss keyboard after adding
    }
  };

  // Function to perform final analysis with selected ingredients
  const performFinalAnalysis = async () => {
    if (selectedIngredients.length === 0) {
      alert('Please select at least one ingredient');
      return;
    }

    setIsAnalyzingIngredients(true);
    
    try {
      console.log('🔍 Starting final analysis with ingredients:', selectedIngredients);
      
      // Convert image to base64
      const { base64 } = await compressImageIfTooLarge(imageUri);
      const base64Url = `data:image/jpeg;base64,${base64}`;
      
      // Prepare the request payload - following the exact backend format
      const requestPayload = {
        type: 'analysis_request',
        step: 'analyze',
        image: base64Url,
        food_name: dishName,
        selected_ingredients: selectedIngredients,
        medications: analysisResult?.medications || []
      };

      console.log('🔍 Request payload:', requestPayload);

      // Format the request exactly as the backend expects
      const requestBody = {
        messages: [
          {
            role: 'user',
            content: JSON.stringify(requestPayload)
          }
        ]
      };

      console.log('🔍 Full request body:', requestBody);

      const response = await fetch('https://hash-backend-eight.vercel.app/api/food-analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      console.log('🔍 Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('🔍 Response error:', errorText);
        throw new Error(`Failed to analyze ingredients: ${response.status}`);
      }

      const result = await response.json();
      console.log('🔍 Analysis result:', result);
      
      // Update the analysis result with the new data
      if (onIngredientsUpdate && result) {
        onIngredientsUpdate(result);
      }
      
      // Close the modal
      onClose();
      
    } catch (error) {
      console.error('Error performing final analysis:', error);
      alert('Failed to analyze ingredients. Please try again.');
    } finally {
      setIsAnalyzingIngredients(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={isAnalyzingIngredients ? undefined : onClose}
    >
      <KeyboardAvoidingView 
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: 20,
        }}>
          <View style={{
            backgroundColor: '#fff',
            borderRadius: 24,
            padding: 24,
            width: '100%',
            maxWidth: 400,
            maxHeight: Platform.OS === 'ios' ? '75%' : '80%',
            shadowColor: '#000',
            shadowOpacity: 0.25,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 10 },
            elevation: 10,
          }}>
            {/* Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <Text style={{
                fontSize: 20,
                fontWeight: 'bold',
                color: COLORS.text,
              }}>
                Customize Ingredients
              </Text>
              <TouchableOpacity 
                onPress={isAnalyzingIngredients ? undefined : onClose}
                style={{ 
                  padding: 4,
                  opacity: isAnalyzingIngredients ? 0.5 : 1
                }}
                disabled={isAnalyzingIngredients}
              >
                <Ionicons name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Ingredients List */}
            <Text style={{
              fontSize: 16,
              fontWeight: '600',
              color: COLORS.text,
              marginBottom: 12,
            }}>
              Select Ingredients:
            </Text>
            
            <ScrollView 
              style={{ maxHeight: 150, marginBottom: 20 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {allIngredients.map((ingredient, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={isAnalyzingIngredients ? undefined : () => toggleIngredient(ingredient)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 8,
                    paddingHorizontal: 12,
                    backgroundColor: selectedIngredients.includes(ingredient) ? '#f0f8ff' : 'transparent',
                    borderRadius: 8,
                    marginBottom: 4,
                    opacity: isAnalyzingIngredients ? 0.7 : 1,
                  }}
                  disabled={isAnalyzingIngredients}
                >
                  <View style={{
                    width: 20,
                    height: 20,
                    borderRadius: 4,
                    borderWidth: 2,
                    borderColor: selectedIngredients.includes(ingredient) ? COLORS.primary : '#ccc',
                    backgroundColor: selectedIngredients.includes(ingredient) ? COLORS.primary : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                  }}>
                    {selectedIngredients.includes(ingredient) && (
                      <Ionicons name="checkmark" size={14} color="#fff" />
                    )}
                  </View>
                  <Text style={{
                    fontSize: 16,
                    color: selectedIngredients.includes(ingredient) ? COLORS.text : COLORS.textSecondary,
                    flex: 1,
                  }}>
                    {ingredient}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Custom Ingredient Input - Smaller Layout */}
            <View style={{ marginBottom: 10 }}>
              <Text style={{
                fontSize: 14,
                fontWeight: '600',
                color: COLORS.text,
                marginBottom: 8,
              }}>
                Add Custom Ingredient:
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TextInput
                  value={customIngredient}
                  onChangeText={setCustomIngredient}
                  style={{
                    flex: 1,
                    borderWidth: 1,
                    borderColor: '#ddd',
                    borderRadius: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    fontSize: 14,
                    marginRight: 8,
                    height: 40,
                    opacity: isAnalyzingIngredients ? 0.7 : 1,
                  }}
                  placeholder="Add custom ingredient"
                  placeholderTextColor={COLORS.textSecondary}
                  onSubmitEditing={addCustomIngredient}
                  editable={!isAnalyzingIngredients}
                  returnKeyType="done"
                  blurOnSubmit={true}
                />
                <TouchableOpacity
                  onPress={isAnalyzingIngredients ? undefined : addCustomIngredient}
                  style={{
                    backgroundColor: isAnalyzingIngredients ? '#ccc' : COLORS.primary,
                    borderRadius: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    height: 40,
                    justifyContent: 'center',
                  }}
                  disabled={isAnalyzingIngredients}
                >
                  <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>Add</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Action Buttons - Smaller Layout */}
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {/* Get Final Analysis Button */}
              <TouchableOpacity
                onPress={performFinalAnalysis}
                disabled={isAnalyzingIngredients || selectedIngredients.length === 0 || !hasChanges}
                style={{
                  flex: 1,
                  backgroundColor: isAnalyzingIngredients || selectedIngredients.length === 0 || !hasChanges ? '#ccc' : '#FF8C42',
                  borderRadius: 12,
                  paddingVertical: 12,
                  alignItems: 'center',
                  height: 44,
                  justifyContent: 'center',
                }}
              >
                {isAnalyzingIngredients ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <ActivityIndicator size="small" color="#fff" style={{ marginRight: 6 }} />
                    <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>
                      Analyzing...
                    </Text>
                  </View>
                ) : (
                  <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>
                    Get Analysis
                  </Text>
                )}
              </TouchableOpacity>

              {/* Cancel Button */}
              <TouchableOpacity
                onPress={isAnalyzingIngredients ? undefined : onClose}
                style={{
                  flex: 1,
                  borderWidth: 1,
                  borderColor: isAnalyzingIngredients ? '#ccc' : COLORS.textSecondary,
                  borderRadius: 12,
                  paddingVertical: 12,
                  alignItems: 'center',
                  height: 44,
                  justifyContent: 'center',
                  opacity: isAnalyzingIngredients ? 0.5 : 1,
                }}
                disabled={isAnalyzingIngredients}
              >
                <Text style={{ 
                  color: isAnalyzingIngredients ? '#ccc' : COLORS.textSecondary, 
                  fontSize: 14, 
                  fontWeight: '600' 
                }}>
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default IngredientsModal; 