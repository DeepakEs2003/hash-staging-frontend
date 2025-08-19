import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

// Category badge component with borders - using same colors as ImageAnalysisScreen
const CategoryBadge = ({ category }: { category: string }) => {
  const COLORS = {
    text: '#222',
    textSecondary: '#666',
    primary: '#FF5A1F',
    danger: '#FF5A5F',
    healthy: '#1DB954',
    background: '#fff',
    card: '#fff',
    border: '#eee',
  };

  const getCategoryStyle = () => {
    switch (category?.toLowerCase()) {
      case 'clearly healthy':
        return {
          backgroundColor: '#fff',
          borderColor: COLORS.healthy,
          textColor: COLORS.healthy,
          icon: 'checkmark-circle'
        };
      case 'clearly unhealthy':
        return {
          backgroundColor: '#fff',
          borderColor: COLORS.danger,
          textColor: COLORS.danger,
          icon: 'alert-circle'
        };
      case 'mixed':
        return {
          backgroundColor: '#fff',
          borderColor: '#FFA500',
          textColor: '#FFA500',
          icon: 'help-circle'
        };
      case 'borderline':
        return {
          backgroundColor: '#fff',
          borderColor: '#FFD600',
          textColor: '#FFD600',
          icon: 'warning'
        };
      default:
        return {
          backgroundColor: '#fff',
          borderColor: '#888',
          textColor: '#888',
          icon: 'help-circle'
        };
    }
  };

  const style = getCategoryStyle();

  return (
    <View style={[styles.categoryBadge, { 
      backgroundColor: style.backgroundColor,
      borderColor: style.borderColor,
      borderWidth: 1.5
    }]}>
      <Ionicons name={style.icon as any} size={16} color={style.textColor} style={{ marginRight: 6 }} />
      <Text style={[styles.categoryBadgeText, { color: style.textColor }]}>
        {category || 'Unknown'}
      </Text>
    </View>
  );
};

interface MultiItemAnalysisScreenProps {
  items: any[];
  images: string[];
  onSelectItem: (index: number | 'summary') => void;
  onBack: () => void;
}

const MultiItemAnalysisScreen: React.FC<MultiItemAnalysisScreenProps> = ({ items, images, onSelectItem, onBack }) => {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={26} color="#222" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select a Meal Item</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {items.map((item, idx) => (
          <TouchableOpacity
            key={idx}
            style={styles.itemCard}
            onPress={() => onSelectItem(idx)}
            activeOpacity={0.85}
          >
            <Image
              source={{ uri: images[idx] }}
              style={styles.itemImage}
              resizeMode="cover"
            />
            <View style={styles.itemInfo}>
              <Text style={styles.itemTitle}>{item.dishName || `Item ${idx + 1}`}</Text>
              <CategoryBadge category={item.category || 'Unknown'} />
            </View>
          </TouchableOpacity>
        ))}
        {/* Summary Card */}
        <TouchableOpacity
          style={[styles.itemCard, { borderColor: '#2A9D8F', borderWidth: 1.5, backgroundColor: '#F0F8F6', flexDirection: 'column', alignItems: 'flex-start', marginBottom: 100 }]}
          onPress={() => onSelectItem('summary')}
          activeOpacity={0.85}
        >
          {/* Show all images as thumbnails for summary */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ width: '100%', marginBottom: 8 }} contentContainerStyle={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}>
            {images.map((img, idx) => (
              <Image
                key={idx}
                source={{ uri: img }}
                style={{ width: 44, height: 44, borderRadius: 8, marginRight: 8, backgroundColor: '#eee', borderWidth: 1, borderColor: '#C8E6E0' }}
                resizeMode="cover"
              />
            ))}
          </ScrollView>
          <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
                          <View style={[styles.itemImage, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#E8F4F1', marginRight: 16 }]}> 
                <Ionicons name="stats-chart" size={36} color="#2A9D8F" />
              </View>
            <View style={styles.itemInfo}>
              <Text style={styles.itemTitle}>Summary</Text>
              <Text style={[styles.itemCategory, { color: '#2A9D8F' }]}>Unified Meal</Text>
              <Text style={styles.itemDesc} numberOfLines={2}>
                View the stitched analysis for the whole meal ({images.length} images).
              </Text>
            </View>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E8F4F1',
    marginBottom: 8,
  },
  backButton: {
    marginRight: 10,
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2A9D8F',
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 40,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 18,
    padding: 12,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  itemImage: {
    width: 70,
    height: 70,
    borderRadius: 12,
    marginRight: 16,
    backgroundColor: '#eee',
  },
  itemInfo: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#222',
    marginBottom: 2,
  },
  itemCategory: {
    fontSize: 14,
    color: '#FE3301',
    fontWeight: '600',
    marginBottom: 4,
  },
  itemDesc: {
    fontSize: 14,
    color: '#666',
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  categoryBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
});

export default MultiItemAnalysisScreen; 