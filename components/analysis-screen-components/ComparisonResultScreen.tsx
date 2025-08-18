import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View, Modal, Dimensions, Pressable } from 'react-native';
import Markdown from 'react-native-markdown-display';

interface ComparisonResultScreenProps {
  result: {
    analysis?: string;
    medication_alert?: string; // Backend sends medication_alert
    medicationAlert?: string; // Fallback for compatibility
    success?: boolean;
    [key: string]: any;
  };
  images?: string[]; // Add images prop to display the comparison images
  onBack: () => void;
}

const ComparisonResultScreen: React.FC<ComparisonResultScreenProps> = ({ result, images, onBack }) => {
  const { analysis } = result;
  // Use medication_alert from backend response, fallback to medicationAlert for compatibility
  const medicationAlert = result.medication_alert || result.medicationAlert;
  
  // State for image preview modal
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>('');
  
  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;

  // Debug logging
  console.log('🔍 ComparisonResultScreen - Full result object:', JSON.stringify(result, null, 2));
  console.log('🔍 ComparisonResultScreen - medicationAlert value:', medicationAlert);
  console.log('🔍 ComparisonResultScreen - medicationAlert type:', typeof medicationAlert);
  console.log('🔍 ComparisonResultScreen - medicationAlert truthy check:', !!medicationAlert);
  console.log('🔍 ComparisonResultScreen - medication_alert from result:', result.medication_alert);
  console.log('🔍 ComparisonResultScreen - images:', images);
  console.log('🔍 ComparisonResultScreen - images length:', images?.length);
  console.log('🔍 ComparisonResultScreen - images truthy check:', !!images);
  console.log('🔍 ComparisonResultScreen - images array content:', images?.map((img, idx) => `Image ${idx}: ${img?.substring(0, 50)}...`));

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

  const handleImagePress = (imageUri: string, title: string) => {
    setPreviewImage(imageUri);
    setPreviewTitle(title);
  };

  const closeImagePreview = () => {
    setPreviewImage(null);
    setPreviewTitle('');
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <Ionicons name="arrow-back" size={26} color="#2A9D8F" />
          </TouchableOpacity>
          <View style={styles.titleContainer}>
            <Text style={styles.headerTitle}>Comparison Result</Text>
            <View style={styles.titleUnderline} />
          </View>
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Images Section */}
        {images && images.length >= 2 && (
          <View style={styles.imagesSection}>
            <Text style={styles.sectionLabel}>Comparison Images</Text>
            <View style={styles.imagesContainer}>
              <TouchableOpacity 
                style={styles.imageWrapper}
                onPress={() => handleImagePress(images[0], 'Before')}
                activeOpacity={0.8}
              >
                <Text style={styles.imageLabel}>Before</Text>
                <Image
                  source={{ uri: images[0] }}
                  style={styles.comparisonImage}
                  resizeMode="cover"
                />
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.imageWrapper}
                onPress={() => handleImagePress(images[1], 'After')}
                activeOpacity={0.8}
              >
                <Text style={styles.imageLabel}>After</Text>
                <Image
                  source={{ uri: images[1] }}
                  style={styles.comparisonImage}
                  resizeMode="cover"
                />
              </TouchableOpacity>
            </View>
          </View>
        )}
        {(!images || images.length < 2) && (
          <View style={styles.imagesSection}>
            <Text style={styles.sectionLabel}>Debug: No Images Available</Text>
            <Text style={{ color: '#666', fontSize: 14 }}>
              Images: {images ? images.length : 'undefined'} | 
              Images truthy: {!!images ? 'true' : 'false'}
            </Text>
          </View>
        )}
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
      
      {/* Image Preview Modal */}
      {previewImage && (
        <>
          <Pressable
            onPress={closeImagePreview}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.8)',
              zIndex: 200,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Image
              source={{ uri: previewImage }}
              style={{ width: '90%', height: '60%', borderRadius: 18, resizeMode: 'contain' }}
            />
            <Pressable onPress={closeImagePreview} style={{ position: 'absolute', top: 40, right: 30, padding: 10 }}>
              <Text style={{ color: '#fff', fontSize: 22, fontWeight: 'bold' }}>✕</Text>
            </Pressable>
          </Pressable>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingTop: 10,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  backButton: {
    marginRight: 15,
    padding: 4,
  },
  titleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#2A9D8F',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  titleUnderline: {
    width: 40,
    height: 3,
    backgroundColor: '#2A9D8F',
    borderRadius: 2,
  },
  scrollContent: {
    padding: 22,
    paddingBottom: 100, // Increased padding to avoid bottom tab footer
  },
  imagesSection: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontWeight: '700',
    color: '#FE3301',
    fontSize: 16,
    marginBottom: 12,
  },
  imagesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  imageWrapper: {
    flex: 1,
    alignItems: 'center',
  },
  imageLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 8,
  },
  comparisonImage: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    backgroundColor: '#eee',
  },
  medicationBox: {
    backgroundColor: '#FFF8E7',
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