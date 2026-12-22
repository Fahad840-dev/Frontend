import React, { useState } from 'react';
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
import * as Location from 'expo-location';

import { registerPartnerGarage } from '../../services/partnerMatchingService';
import { useSessionProfile } from '../../lib/session';

const SERVICE_CATEGORIES = [
  { value: 'battery', label: 'Battery / SOH' },
  { value: 'brakes', label: 'Brakes & Suspension' },
  { value: 'tires', label: 'Tires & Alignment' },
  { value: 'charging', label: 'Charging / OBC' },
  { value: 'wiring', label: 'Wiring / Sensors' },
  { value: 'cooling', label: 'Thermal / Cooling' },
  { value: 'software', label: 'Software / Diagnostics' },
  { value: 'general', label: 'General Service' },
];

const GarageRegistrationScreen = () => {
  const router = useRouter();
  const { profile, loading: profileLoading, error: profileError } =
    useSessionProfile();

  const [garageName, setGarageName] = useState('');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [location, setLocation] = useState('');
  const [services, setServices] = useState([]);
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleService = (value) => {
    setServices((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  };

  const useCurrentLocation = async () => {
    setLocating(true);
    setError('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setError('Location permission is required to attach coordinates.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({});
      setCoords({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
    } catch {
      setError('Could not read your current location.');
    } finally {
      setLocating(false);
    }
  };

  const submit = async () => {
    setError('');
    if (garageName.trim().length < 2) {
      setError('Enter a valid garage name.');
      return;
    }
    if (phone.trim().length < 7) {
      setError('Enter a valid contact phone number.');
      return;
    }
    if (address.trim().length < 5) {
      setError('Enter your garage address.');
      return;
    }
    if (location.trim().length < 2) {
      setError('Enter the city/area used for matching.');
      return;
    }
    if (services.length === 0) {
      setError('Select at least one service category.');
      return;
    }
    if (!profile) {
      setError('Profile not ready. Please try again.');
      return;
    }

    setSaving(true);
    try {
      await registerPartnerGarage({
        garage_name: garageName.trim(),
        description: description.trim() || null,
        phone: phone.trim(),
        address: address.trim(),
        location: location.trim(),
        latitude: coords?.latitude ?? null,
        longitude: coords?.longitude ?? null,
        services,
      });
      Alert.alert('Success', 'Garage registered successfully.');
      router.replace('/partner-dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not register garage.');
    } finally {
      setSaving(false);
    }
  };

  if (profileLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#087F5B" />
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

  if (profile.role !== 'partner') {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          Only service partner accounts can register a garage.
        </Text>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Register Your Garage</Text>
      <Text style={styles.subtitle}>
        Tell EV owners about your services. Matching uses the exact service category and city/area.
      </Text>

      <Text style={styles.label}>Garage Name</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Green Auto EV Care"
        value={garageName}
        onChangeText={setGarageName}
      />

      <Text style={styles.label}>Description</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="What does your garage specialize in?"
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
      />

      <Text style={styles.label}>Phone</Text>
      <TextInput
        style={styles.input}
        placeholder="+92 300 1234567"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
      />

      <Text style={styles.label}>Address</Text>
      <TextInput
        style={styles.input}
        placeholder="Street address"
        value={address}
        onChangeText={setAddress}
      />

      <Text style={styles.label}>City / Area (used for matching)</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Lahore"
        value={location}
        onChangeText={setLocation}
      />

      <Text style={styles.label}>Services Offered</Text>
      <View style={styles.chips}>
        {SERVICE_CATEGORIES.map((item) => {
          const selected = services.includes(item.value);
          return (
            <Pressable
              key={item.value}
              style={[styles.chip, selected && styles.chipSelected]}
              onPress={() => toggleService(item.value)}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <TouchableOpacity
        style={styles.locationButton}
        onPress={() => void useCurrentLocation()}
        disabled={locating}
      >
        <Text style={styles.secondaryButtonText}>
          {locating
            ? 'Getting location...'
            : coords
            ? `Location attached (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})`
            : 'Use Current Location (optional)'}
        </Text>
      </TouchableOpacity>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <TouchableOpacity
        style={[styles.button, saving && styles.disabledButton]}
        onPress={() => void submit()}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Register Garage</Text>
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
    backgroundColor: '#F3F7F6',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    backgroundColor: '#F3F7F6',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 12,
  },
  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#12372A',
    marginTop: 10,
  },
  subtitle: {
    color: '#718078',
    marginTop: 8,
    marginBottom: 22,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#294638',
    marginBottom: 7,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE6E0',
    borderRadius: 9,
    padding: 12,
    marginBottom: 16,
    color: '#222222',
  },
  textArea: {
    height: 90,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  chipSelected: {
    backgroundColor: '#087F5B',
    borderColor: '#087F5B',
  },
  chipText: {
    color: '#334155',
    fontSize: 13,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: '#FFFFFF',
  },
  locationButton: {
    padding: 13,
    borderRadius: 9,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    marginBottom: 16,
  },
  button: {
    backgroundColor: '#087F5B',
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
  errorText: {
    color: '#B91C1C',
    marginBottom: 12,
  },
});

export default GarageRegistrationScreen;
