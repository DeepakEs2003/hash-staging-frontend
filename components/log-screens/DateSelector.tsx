import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

interface Day {
  label: string;
  date: string;
  isSelected: boolean;
  progress?: number; // 0 to 1
  isFuture?: boolean; // add this
}

interface DateSelectorProps {
  days: Day[];
  onSelect: (index: number) => void;
}

const CIRCLE_SIZE = 28;
const RADIUS = 12;
const STROKE_WIDTH = 3;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const DateSelector: React.FC<DateSelectorProps> = ({ days, onSelect }) => {
  return (
    <View style={styles.row}>
      {days.map((day, idx) => {
        const progress = typeof day.progress === 'number' ? day.progress : 0;
        const strokeDashoffset = CIRCUMFERENCE - progress * CIRCUMFERENCE;
        const content = (
          <>
            <View style={styles.progressCircleWrapper}>
              <Svg width={CIRCLE_SIZE} height={CIRCLE_SIZE}>
                {/* Background ring */}
                <Circle
                  cx={CIRCLE_SIZE / 2}
                  cy={CIRCLE_SIZE / 2}
                  r={RADIUS}
                  stroke="#E6E6E6"
                  strokeWidth={STROKE_WIDTH}
                  fill="none"
                />
                {/* Progress ring */}
                <Circle
                  cx={CIRCLE_SIZE / 2}
                  cy={CIRCLE_SIZE / 2}
                  r={RADIUS}
                  stroke={day.isSelected ? '#FF5A1F' : '#F9A23B'}
                  strokeWidth={STROKE_WIDTH}
                  fill="none"
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  transform={`rotate(-90 ${CIRCLE_SIZE / 2} ${CIRCLE_SIZE / 2})`}
                />
              </Svg>
              <Text style={[styles.dayLabel, day.isSelected && styles.selectedDayLabel]}>{day.label}</Text>
            </View>
            <View style={styles.dateCircleWrapper}>
              <View style={[styles.dateCircle, day.isSelected && styles.selectedDateCircle]}>
                <Text style={[styles.dateText, day.isSelected && styles.selectedDateText]}>{day.date}</Text>
              </View>
            </View>
          </>
        );
        return (
          <TouchableOpacity
            key={day.label + day.date}
            style={[
              styles.dayContainer,
              day.isFuture && { opacity: 0.4 }, // visually indicate disabled
            ]}
            onPress={() => {
              if (!day.isFuture) onSelect(idx);
            }}
            activeOpacity={day.isFuture ? 1 : 0.8}
            disabled={day.isFuture}
          >
            {day.isSelected ? (
              <View style={styles.selectedPillBg}>
                {content}
              </View>
            ) : (
              content
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 8,
    marginTop: 8,
    marginBottom: 16,
  },
  dayContainer: {
    alignItems: 'center',
    marginHorizontal: 4,
  },
  selectedPillBg: {
    backgroundColor: '#FFF6ED',
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 2,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: 'rgba(255, 90, 31, 0.08)',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 1,
  },
  progressCircleWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
    width: 28,
    height: 28,
    position: 'relative',
  },
  dayLabel: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 28,
    height: 28,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 16,
    color: '#B2A77A',
    fontWeight: '600',
    lineHeight: 28,
  },
  selectedDayLabel: {
    color: '#FF5A1F',
    fontWeight: '700',
  },
  dateCircleWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F5F3EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedDateCircle: {
    backgroundColor: '#FF5A1F',
  },
  dateText: {
    fontSize: 15,
    color: '#B2A77A',
    fontWeight: '700',
  },
  selectedDateText: {
    color: '#fff',
    fontWeight: '700',
  },
});

export default DateSelector; 