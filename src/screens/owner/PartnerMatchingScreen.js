
import React, { useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';

import {
  findMatchingPartners,
  sendPartnerRequest,
} from '../../services/partnerMatchingService';

export default function PartnerMatchingScreen() {

  // Demo customer ID
  const customerId = 1;

  const [service, setService] = useState('Battery Repair');
  const [location, setLocation] = useState('Lahore');

  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sendingId, setSendingId] = useState(null);
  const [requestedIds, setRequestedIds] = useState([]);

  // Search matching partners
  const searchPartners = async () => {

    if (!service.trim() || !location.trim()) {
      Alert.alert('Required', 'Enter service and location.');
      return;
    }

    try {
      setLoading(true);
      setPartners([]);
      setRequestedIds([]);

      const result = await findMatchingPartners(
        service,
        location
      );

      setPartners(result.partners || []);

      if (!result.partners || result.partners.length === 0) {
        Alert.alert('No Partners', 'No matching partners found.');
      }

    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  // Send partner request
  const requestPartner = async (partnerId) => {

    try {
      setSendingId(partnerId);

      const result = await sendPartnerRequest(
        customerId,
        partnerId,
        service
      );

      setRequestedIds(previous => [...previous, partnerId]);

      Alert.alert(
        'Request Sent',
        result.message || 'Your service request was sent successfully.'
      );

    } catch (error) {
      Alert.alert('Request Failed', error.message);
    } finally {
      setSendingId(null);
    }
  };

  // Partner card
  const renderPartner = ({ item }) => (

    <View style={styles.card}>

      <View style={styles.cardHeader}>

        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.name?.charAt(0) || 'P'}
          </Text>
        </View>

        <View style={styles.partnerDetails}>
          <Text style={styles.partnerName}>
            {item.name}
          </Text>

          <Text style={styles.location}>
            {item.location}
          </Text>
        </View>

        <View style={styles.scoreBox}>
          <Text style={styles.score}>
            {item.compatibility}%
          </Text>

          <Text style={styles.scoreLabel}>
            Match
          </Text>
        </View>

      </View>

      <View style={styles.divider} />

      <Text style={styles.info}>
        Skills: {item.skills}
      </Text>

      <Text style={styles.info}>
        Experience: {item.experience} years
      </Text>

      <View style={styles.availableRow}>
        <View style={styles.dot} />
        <Text style={styles.availableText}>Available</Text>
      </View>

      <TouchableOpacity
        style={[
          styles.requestButton,
          requestedIds.includes(item.id) && styles.disabledButton
        ]}
        disabled={
          requestedIds.includes(item.id) ||
          sendingId !== null
        }
        onPress={() => requestPartner(item.id)}
      >

        {sendingId === item.id ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>
            {requestedIds.includes(item.id)
              ? 'Request Sent'
              : 'Send Request'}
          </Text>
        )}

      </TouchableOpacity>

    </View>
  );

  return (

    <View style={styles.container}>

      <Text style={styles.heading}>
        Find EV Partners
      </Text>

      <Text style={styles.subtitle}>
        Find the best service partner for your electric vehicle.
      </Text>

      <View style={styles.searchCard}>

        <Text style={styles.label}>Required Service</Text>

        <TextInput
          style={styles.input}
          value={service}
          onChangeText={setService}
          placeholder="Enter service"
        />

        <Text style={styles.label}>Your Location</Text>

        <TextInput
          style={styles.input}
          value={location}
          onChangeText={setLocation}
          placeholder="Enter location"
        />

        <TouchableOpacity
          style={styles.searchButton}
          onPress={searchPartners}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>
              Find Matching Partners
            </Text>
          )}
        </TouchableOpacity>

      </View>

      <Text style={styles.sectionTitle}>
        Recommended Partners
      </Text>

      <FlatList
        data={partners}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderPartner}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 30 }}
        ListEmptyComponent={
          !loading ? (
            <Text style={styles.emptyText}>
              Search to view matching partners.
            </Text>
          ) : null
        }
      />

    </View>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#f5f5f7',
    padding: 18,
  },

  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#1d1d1f',
    marginTop: 10,
  },

  subtitle: {
    color: '#6e6e73',
    marginTop: 6,
    marginBottom: 18,
  },

  searchCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 13,
    marginBottom: 20,
    elevation: 2,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3a3a3c',
    marginBottom: 7,
  },

  input: {
    borderWidth: 1,
    borderColor: '#dedee2',
    borderRadius: 9,
    padding: 12,
    marginBottom: 14,
    color: '#1d1d1f',
  },

  searchButton: {
    backgroundColor: '#0062cc',
    padding: 14,
    borderRadius: 9,
    alignItems: 'center',
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#1d1d1f',
    marginBottom: 12,
  },

  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 13,
    marginBottom: 14,
    elevation: 2,
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#e8f2ff',
    justifyContent: 'center',
    alignItems: 'center',
  },

  avatarText: {
    fontSize: 20,
    color: '#0062cc',
    fontWeight: 'bold',
  },

  partnerDetails: {
    flex: 1,
    marginLeft: 11,
  },

  partnerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1d1d1f',
  },

  location: {
    color: '#6e6e73',
    marginTop: 4,
  },

  scoreBox: {
    backgroundColor: '#e8f2ff',
    padding: 9,
    borderRadius: 9,
    alignItems: 'center',
  },

  score: {
    color: '#0062cc',
    fontWeight: 'bold',
    fontSize: 17,
  },

  scoreLabel: {
    color: '#6e6e73',
    fontSize: 11,
  },

  divider: {
    height: 1,
    backgroundColor: '#e5e5ea',
    marginVertical: 13,
  },

  info: {
    color: '#636366',
    marginBottom: 8,
  },

  availableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
  },

  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#007aff',
    marginRight: 7,
  },

  availableText: {
    color: '#007aff',
    fontWeight: '600',
  },

  requestButton: {
    backgroundColor: '#0062cc',
    padding: 13,
    borderRadius: 9,
    alignItems: 'center',
    marginTop: 8,
  },

  disabledButton: {
    backgroundColor: '#6e6e73',
  },

  emptyText: {
    textAlign: 'center',
    color: '#8e8e93',
    marginTop: 20,
  },

});
