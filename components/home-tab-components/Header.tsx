import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';

interface HeaderProps {
  userAvatar?: string;
  onNotificationPress?: () => void;
  onProfilePress?: () => void;
}

const Header: React.FC<HeaderProps> = ({ userAvatar, onNotificationPress, onProfilePress }) => {
  return (
    <View style={styles.headerRow}>
      {userAvatar ? (
        <TouchableOpacity onPress={onProfilePress}>
          <Image source={{ uri: userAvatar }} style={styles.avatar} />
        </TouchableOpacity>
      ) : null}
      <Image source={require('@/assets/header-logo.png')} style={styles.logo} />
      <TouchableOpacity style={styles.notifBtn} onPress={onNotificationPress}>
        <Ionicons name="notifications-outline" size={26} color="#002B20" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 20,
    // backgroundColor: 'red',
  },
  avatar: { 
    width: 40, 
    height: 40, 
    borderRadius: 20, 
    borderWidth: 2, 
    borderColor: '#fff' 
  },
  logo: { 
    width: 100, 
    height: 40, 
    resizeMode: 'contain' 
  },
  notifBtn: { 
    backgroundColor: '#fff', 
    borderRadius: 20, 
    padding: 6, 
    elevation: 2 
  },
});

export default Header; 