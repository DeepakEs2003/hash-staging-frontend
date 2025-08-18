import FloatingCameraButton from '@/components/FloatingCameraButton';
import FloatingCameraScreen from '@/components/FloatingCameraScreen';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import HomeStack from './HomeStack';
import LogStack from './LogStack';
import MedicineScreen from './Medicine';
import SettingsScreen from './Settings';
import ChatScreen from './Chat';


const Tab = createBottomTabNavigator();

// Custom Tab Bar Icon Component
const CustomTabIcon = ({ route, focused, color, size }: any) => {
  const getIcon = () => {
    switch (route.name) {
      case 'Home':
        return (
          <View style={[styles.iconContainer, focused && styles.activeIconContainer]}>
            <Ionicons 
              name={focused ? 'home' : 'home-outline'} 
              size={focused ? size + 2 : size} 
              color={focused ? '#2A9D8F' : color} 
            />
          </View>
        );
      case 'Log':
        return (
          <View style={[styles.iconContainer, focused && styles.activeIconContainer]}>
            <MaterialCommunityIcons 
              name={focused ? 'clock-time-four' : 'clock-time-four-outline'} 
              size={focused ? size + 2 : size} 
              color={focused ? '#2A9D8F' : color} 
            />
          </View>
        );
      case 'Settings':
        return (
          <View style={[styles.iconContainer, focused && styles.activeIconContainer]}>
            <Ionicons 
              name={focused ? 'settings' : 'settings-outline'} 
              size={focused ? size + 2 : size} 
              color={focused ? '#2A9D8F' : color} 
            />
          </View>
        );
      case 'Medicine':
        return (
          <View style={[styles.iconContainer, focused && styles.activeIconContainer]}>
            <MaterialCommunityIcons 
              name={focused ? 'pill' : 'pill'} 
              size={focused ? size + 2 : size} 
              color={focused ? '#2A9D8F' : color} 
            />
          </View>
        );
      case 'Chat':
        return (
          <View style={[styles.iconContainer, focused && styles.activeIconContainer]}>
            <Ionicons 
              name={focused ? 'sparkles' : 'sparkles-outline'} 
              size={focused ? size + 2 : size} 
              color={focused ? '#2A9D8F' : color} 
            />
          </View>
        );
      default:
        return (
          <View style={[styles.iconContainer, focused && styles.activeIconContainer]}>
            <Ionicons 
              name="ellipse-outline" 
              size={focused ? size + 2 : size} 
              color={focused ? '#2A9D8F' : color} 
            />
          </View>
        );
    }
  };
  return getIcon();
};

interface TabsNavigatorProps {
  initialTab?: string;
}

export default function TabsNavigator({ initialTab = 'Home' }: TabsNavigatorProps) {
  const [showCameraScreen, setShowCameraScreen] = useState(false);
  const [currentTab, setCurrentTab] = useState(initialTab);
  
  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator
        initialRouteName={initialTab}
        screenListeners={{
          tabPress: (e) => {
            setCurrentTab(e.target?.split('-')[0] || 'Home');
          },
        }}
        screenOptions={({ route }) => ({
          tabBarIcon: ({ color, size, focused }) => (
            <CustomTabIcon route={route} focused={focused} color={color} size={size} />
          ),
          tabBarActiveTintColor: '#2A9D8F',
          tabBarInactiveTintColor: '#002B20',
          tabBarLabelStyle: styles.tabLabel,
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarItemStyle: styles.tabBarItem,
          tabBarHideOnKeyboard: true,
        })}
      >
        <Tab.Screen 
          name="Home" 
          component={HomeStack}
          options={{
            tabBarLabel: 'Home',
          }}
        />
        <Tab.Screen 
          name="Log" 
          component={LogStack}
          options={{
            tabBarLabel: 'Log',
          }}
        />
        <Tab.Screen 
          name="Medicine" 
          component={MedicineScreen}
          options={{
            tabBarLabel: 'Medicine',
          }}
        />
        <Tab.Screen 
          name="Chat" 
          component={ChatScreen}
          options={{
            tabBarLabel: 'Chat',
          }}
        />
        <Tab.Screen 
          name="Settings" 
          component={SettingsScreen}
          options={{
            tabBarLabel: 'Settings',
          }}
        />
      </Tab.Navigator>
      {currentTab !== 'Chat' && currentTab !== 'Settings' && currentTab !== 'Medicine' && (
        <FloatingCameraButton onPress={() => setShowCameraScreen(true)} />
      )}
      {showCameraScreen && (
        <View style={styles.modalOverlay}>
          <FloatingCameraScreen onBack={() => setShowCameraScreen(false)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: Platform.OS === 'ios' ? 90 : 70,
    paddingBottom: Platform.OS === 'ios' ? 20 : 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#eeeeee',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  tabBarItem: {
    paddingVertical: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'sans-serif-medium',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 2,
  },
  activeIconContainer: {
    transform: [{ scale: 1.1 }],
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.12)',
    zIndex: 999,
  },
}); 