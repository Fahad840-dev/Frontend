import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import {
  createMechanicRequest,
  getMechanics,
} from '../../services/mechanicRequestService';
import { useSessionProfile } from '../../lib/session';

const RequestMechanicScreen = () => {
  const router = useRouter();
  const { profile, loading: profileLoading, error: profileError } =
    useSessionProfile();

  const [mechanics, setMechanics] = useState([]);
  const [mechanicsLoading, setMechanicsLoading] = useState(true);
  const [mechanicsError, setMechanicsError] = useState('');
  const [mechanicId, setMechanicId] = useState(null);
  const [vehicle, setVehicle] = useState('');
  const [problem, setProblem] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadMechanics = async () => {
      setMechanicsLoading(true);
      setMechanicsError('');
      try {
        const data = await getMechanics();
        if (active) setMechanics(Array.isArray(data) ? data : []);
      } catch (err) {
        if (active) {
          setMechanicsError(
            err instanceof Error ? err.message : 'Could not load mechanics.'
          );
        }
      } finally {
        if (active) setMechanicsLoading(false);
      }
    };
    void loadMechanics();
    return () => {
      active = false;
    };
  }, []);

  const submitRequest = async () => {
    setError('');
    if (!profile) {
      setError('Your profile is not ready yet. Please wait or sign in again.');
      return;
    }
    if (profile.role !== 'ev_owner') {
      setError('Only EV owner accounts can create mechanic requests.');
      return;
    }
    if (!mechanicId) {
      setError('Please choose a mechanic.');
      return;
    }
    if (!vehicle.trim() || problem.trim().length < 5) {
      setError('Enter a vehicle name and a problem description (at least 5 characters).');
      return;
    }

    setLoading(true);
    try {
      await createMechanicRequest({
        owner_id: profile.id,
        mechanic_id: mechanicId,
        vehicle_name: vehicle.trim(),
        problem_description: problem.trim(),
      });
      setVehicle('');
      setProblem('');
      Alert.alert('Success', 'Your mechanic request has been submitted.');
      router.push('/tracking');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setLoading(false);
    }
  };

  if (profileLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#16A34A" />
        <Text>Loading your profile...</Text>
      </View>
    );
  }

  if (profileError || !profile) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{profileError || 'Profile unavailable.'}</Text>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Request a Mechanic</Text>
      <Text style={styles.subtitle}>
        Tell us about your EV problem and choose an available mechanic.
      </Text>

      <Text style={styles.label}>Select Mechanic</Text>
      {mechanicsLoading ? (
        <ActivityIndicator color="#16A34A" style={styles.inlineLoader} />
      ) : mechanicsError ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{mechanicsError}</Text>
        </View>
      ) : mechanics.length === 0 ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>
            No active mechanics are available right now.
          </Text>
        </View>
      ) : (
        <View style={styles.mechanicList}>
          {mechanics.map((mechanic) => {
            const selected = mechanicId === mechanic.id;
            return (
              <Pressable
                key={mechanic.id}
                style={[styles.mechanicRow, selected && styles.mechanicRowSelected]}
                onPress={() => setMechanicId(mechanic.id)}
              >
                <View style={[styles.radio, selected && styles.radioSelected]} />
                <View style={styles.mechanicInfo}>
                  <Text style={styles.mechanicName}>{mechanic.full_name}</Text>
                  {mechanic.phone ? (
                    <Text style={styles.mechanicPhone}>{mechanic.phone}</Text>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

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

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <TouchableOpacity
        style={[styles.button, loading && styles.disabledButton]}
        onPress={() => void submitRequest()}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Submit Mechanic Request</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
        <Text style={styles.secondaryButtonText}>Back to Dashboard</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 12,
  },
  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#0F172A',
    marginTop: 15,
  },
  subtitle: {
    color: '#64748B',
    marginTop: 8,
    marginBottom: 22,
  },
  label: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#334155',
    marginBottom: 8,
  },
  inlineLoader: {
    marginBottom: 18,
  },
  mechanicList: {
    gap: 10,
    marginBottom: 20,
  },
  mechanicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 13,
    gap: 12,
  },
  mechanicRowSelected: {
    borderColor: '#16A34A',
    backgroundColor: '#F0FDF4',
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#94A3B8',
  },
  radioSelected: {
    borderColor: '#16A34A',
    backgroundColor: '#16A34A',
  },
  mechanicInfo: {
    flex: 1,
  },
  mechanicName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  mechanicPhone: {
    marginTop: 2,
    color: '#64748B',
    fontSize: 13,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 14,
    marginBottom: 20,
    fontSize: 15,
  },
  textArea: {
    height: 130,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
  },
  errorText: {
    color: '#B91C1C',
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#16A34A',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  disabledButton: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  secondaryButton: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  secondaryButtonText: {
    color: '#334155',
    fontWeight: '600',
  },
});

export default RequestMechanicScreen;
