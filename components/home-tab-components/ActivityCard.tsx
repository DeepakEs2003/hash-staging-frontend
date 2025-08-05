import Container from '@/components/Container';
import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

interface ActivityData {
  food: string;
  calories: number;
  time: string;
  serving: string;
  macros: { c: number; p: number; f: number; s: number };
  image: any;
}

interface ActivityCardProps {
  activity: ActivityData;
  onCaloriePress?: () => void;
}

const ActivityCard: React.FC<ActivityCardProps> = ({ activity, onCaloriePress }) => {
  return (
    <Container style={styles.activityCard}>
      <View style={styles.activityRow}>
        <Image source={activity.image} style={styles.activityImage} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.activityFood}>{activity.food}</Text>
            <Text style={styles.activityCalText}>{activity.calories} Cal</Text>
          </View>
          <Text style={styles.activityMeta}>
            {activity.time} - {activity.serving}
          </Text>
          <View style={styles.macrosInlineRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }}>
              <MaterialIcons name="egg" size={14} color="#A259FF" style={{ marginRight: 2 }} />
              <Text style={styles.macroInline}>{activity.macros.p}g</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }}>
              <MaterialIcons name="eco" size={14} color="#FF6B6B" style={{ marginRight: 2 }} />
              <Text style={styles.macroInline}>{activity.macros.c}g</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginRight: 8 }}>
              <MaterialIcons name="water-drop" size={14} color="#FFB86B" style={{ marginRight: 2 }} />
              <Text style={styles.macroInline}>{activity.macros.f}g</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <MaterialIcons name="icecream" size={14} color="#FFB6C1" style={{ marginRight: 2 }} />
              <Text style={styles.macroInline}>{activity.macros.s}g</Text>
            </View>
          </View>
        </View>
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  activityCard: { 
    marginHorizontal: 16, 
    paddingVertical: 10, 
    paddingHorizontal: 12 
  },
  activityRow: { 
    flexDirection: 'row', 
    alignItems: 'center' 
  },
  activityImage: { 
    width: 56, 
    height: 56, 
    borderRadius: 12, 
    backgroundColor: '#eee' 
  },
  activityFood: { 
    fontSize: 15, 
    fontWeight: '600', 
    color: '#222' 
  },
  activityMeta: { 
    fontSize: 12, 
    color: '#888', 
    marginTop: 2 
  },
  macrosInlineRow: { 
    flexDirection: 'row', 
    marginTop: 4 
  },
  macroInline: { 
    fontSize: 12, 
    color: '#7D7562', 
    marginRight: 8, 
    fontWeight: '600' 
  },
  activityCalBtn: { 
    // removed, not needed anymore
  },
  activityCalText: { 
    color: '#FF4B2B', 
    fontWeight: '700', 
    fontSize: 13 
  },
});

export default ActivityCard; 