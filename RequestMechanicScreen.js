
import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

import {
  createMechanicRequest,
} from '../../services/mechanicRequestService';

const OWNER_ID = 1;
const MECHANIC_ID = 2;

const CreateMechanicRequestScreen = ({ navigation }) => {
  const [vehicle, setVehicle] = useState('');
  const [problem, setProblem] = useState('');
  const [loading, setLoading] = useState(false);

  const submitRequest = async () => {
    if (!vehicle.trim() || !problem.trim()) {
      Alert.alert('Required', 'Please fill in all fields.');
      return;
    }

    setLoading(true);

    try {
      const result = await createMechanicRequest({
        owner_id: OWNER_ID,
        mechanic_id: MECHANIC_ID,
        vehicle_name: vehicle.trim(),
        problem_description: problem.trim(),
      });

      Alert.alert(
        'Success',
        'Your mechanic request has been submitted.',
        [
          {
            text: 'Track Request',
            onPress: () => navigation.navigate(
              'OwnerTracking',
              { ownerId: OWNER_ID }
            ),
          },
        ]
      );

      setVehicle('');
      setProblem('');

    } catch (error) {
      Alert.alert('Request Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>Request a Mechanic</Text>

      <Text style={styles.subtitle}>
        Tell us about your EV problem.
      </Text>

      <Text style={styles.label}>Vehicle Name</Text>

      <TextInput
        style={styles.input}
        placeholder="e.g. Tesla Model 3"
        value={vehicle}
        onChangeText={setVehicle}
      />

      <Text style={styles.label}>Describe Your Problem</Text>

      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Describe your EV problem..."
        value={problem}
        onChangeText={setProblem}
        multiline
        numberOfLines={5}
        textAlignVertical="top"
      />

      <TouchableOpacity
        style={styles.button}
        onPress={submitRequest}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>
            Submit Mechanic Request
          </Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#efeff4',
    padding: 20,
  },
  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#1d1d1f',
    marginTop: 15,
  },
  subtitle: {
    color: '#6e6e73',
    marginTop: 8,
    marginBottom: 25,
  },
  label: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#3a3a3c',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#c7c7cc',
    borderRadius: 10,
    padding: 14,
    marginBottom: 20,
    fontSize: 15,
  },
  textArea: {
    height: 130,
  },
  button: {
    backgroundColor: '#007aff',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 30,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
});

export default CreateMechanicRequestScreen;
