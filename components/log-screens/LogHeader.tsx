import { useUser } from '@clerk/clerk-expo';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { router } from 'expo-router';
import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

// Define the tab navigator param list
 type TabParamList = {
   Home: undefined;
   Log: undefined;
   Medicine: undefined;
   Settings: undefined;
 };

interface LogHeaderProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

const LogHeader: React.FC<LogHeaderProps> = ({ onRefresh, isRefreshing = false }) => {
  const { user } = useUser();
  const navigation = useNavigation<NavigationProp<TabParamList>>();
  const avatarUrl = user?.imageUrl;
  return (
    <View style={styles.headerContainer}>
      <Text style={styles.title}>Nutrition Log</Text>
      <View style={styles.headerActions}>
        {onRefresh && (
          <TouchableOpacity 
            onPress={onRefresh} 
            style={styles.refreshButton}
            disabled={isRefreshing}
          >
            <MaterialIcons 
              name="refresh" 
              size={24} 
              color={isRefreshing ? "#B2A77A" : "#524500"} 
            />
          </TouchableOpacity>
        )}
        <View style={styles.avatarWrapper}>
          <TouchableOpacity onPress={() => {
            setTimeout(() => {
              router.push('/?tab=Settings');
            }, 120);
          }}>
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 8,
    width: '100%',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#524500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  refreshButton: {
    padding: 8,
    borderRadius: 8,
  },
  avatarWrapper: {
    position: 'relative',
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
 
});

export default LogHeader; 