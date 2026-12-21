
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import MechanicRequestsScreen from '../screens/mechanic/MechanicRequestsScreen';
import CreateMechanicRequestScreen from '../screens/owner/CreateMechanicRequestScreen';
import OwnerTrackingScreen from '../screens/owner/OwnerTrackingScreen';

const Stack = createNativeStackNavigator();

const HomeScreen = ({ navigation }) => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>EV Care</Text>
      <Text style={styles.subtitle}>Mechanic Service Management</Text>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('CreateRequest')}
      >
        <Text style={styles.buttonText}>Request a Mechanic</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('OwnerTracking', {
          ownerId: 1,
        })}
      >
        <Text style={styles.buttonText}>Track My Requests</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('MechanicRequests')}
      >
        <Text style={styles.buttonText}>Mechanic Dashboard</Text>
      </TouchableOpacity>
    </View>
  );
};

const AppNavigator = () => {
  return (
    <Stack.Navigator initialRouteName="Home">
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: 'EV Care Dashboard' }}
      />

      <Stack.Screen
        name="CreateRequest"
        component={CreateMechanicRequestScreen}
        options={{ title: 'Request Mechanic' }}
      />

      <Stack.Screen
        name="OwnerTracking"
        component={OwnerTrackingScreen}
        options={{ title: 'Service Tracking' }}
      />

      <Stack.Screen
        name="MechanicRequests"
        component={MechanicRequestsScreen}
        options={{ title: 'Mechanic Dashboard' }}
      />
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 25,
    backgroundColor: '#efeff4',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#007aff',
  },
  subtitle: {
    textAlign: 'center',
    color: '#6e6e73',
    marginBottom: 35,
    marginTop: 10,
  },
  button: {
    backgroundColor: '#007aff',
    padding: 17,
    borderRadius: 10,
    marginBottom: 15,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
});

export default AppNavigator;
