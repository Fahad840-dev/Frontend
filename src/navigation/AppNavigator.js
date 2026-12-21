
import React from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

import { createNativeStackNavigator } from '@react-navigation/native-stack';

// Existing screens
import MechanicRequestsScreen from '../screens/mechanic/MechanicRequestsScreen';
import CreateMechanicRequestScreen from '../screens/owner/CreateMechanicRequestScreen';
import OwnerTrackingScreen from '../screens/owner/OwnerTrackingScreen';

// NEW S1-10 screens
import PartnerMatchingScreen from '../screens/owner/PartnerMatchingScreen';
import PartnerDashboardScreen from '../screens/mechanic/PartnerDashboardScreen';

const Stack = createNativeStackNavigator();

const HomeScreen = ({ navigation }) => {
  return (
    <View style={styles.container}>

      <Text style={styles.title}>EV Care</Text>

      <Text style={styles.subtitle}>
        Mechanic Service Management
      </Text>

      {/* Existing features */}

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('CreateRequest')}
      >
        <Text style={styles.buttonText}>
          Request a Mechanic
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('OwnerTracking', {
          ownerId: 1,
        })}
      >
        <Text style={styles.buttonText}>
          Track My Requests
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('MechanicRequests')}
      >
        <Text style={styles.buttonText}>
          Mechanic Dashboard
        </Text>
      </TouchableOpacity>

      {/* NEW S1-10 features */}

      <Text style={styles.sectionTitle}>
        Partner Matching System
      </Text>

      <TouchableOpacity
        style={styles.partnerButton}
        onPress={() => navigation.navigate('PartnerMatching')}
      >
        <Text style={styles.buttonText}>
          Find Matching Partners
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.partnerButton}
        onPress={() => navigation.navigate('PartnerDashboard')}
      >
        <Text style={styles.buttonText}>
          Partner Request Dashboard
        </Text>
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

      {/* Existing navigation */}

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

      {/* NEW S1-10 navigation */}

      <Stack.Screen
        name="PartnerMatching"
        component={PartnerMatchingScreen}
        options={{ title: 'Find EV Partners' }}
      />

      <Stack.Screen
        name="PartnerDashboard"
        component={PartnerDashboardScreen}
        options={{ title: 'Partner Dashboard' }}
      />

    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({

  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 25,
    backgroundColor: '#F1F5F9',
  },

  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#16A34A',
  },

  subtitle: {
    textAlign: 'center',
    color: '#64748B',
    marginBottom: 35,
    marginTop: 10,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#166534',
    marginTop: 15,
    marginBottom: 12,
  },

  button: {
    backgroundColor: '#16A34A',
    padding: 17,
    borderRadius: 10,
    marginBottom: 15,
    alignItems: 'center',
  },

  partnerButton: {
    backgroundColor: '#087F5B',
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
