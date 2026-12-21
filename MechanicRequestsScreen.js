
import React, { useEffect, useState, useCallback } from 'react';

import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';

import RequestCard from '../../components/RequestCard';

import {
  getMechanicRequests,
  respondToRequest,
} from '../../services/mechanicRequestService';

// Temporary mechanic ID for testing.
// Replace with the logged-in mechanic ID later.
const MECHANIC_ID = 2;

const MechanicRequestsScreen = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadRequests = useCallback(async () => {
    try {
      const data = await getMechanicRequests(MECHANIC_ID);
      setRequests(data);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();

    const interval = setInterval(() => {
      loadRequests();
    }, 5000);

    return () => clearInterval(interval);
  }, [loadRequests]);

  const handleDecision = async (requestId, decision) => {
    try {
      await respondToRequest(
        requestId,
        MECHANIC_ID,
        decision
      );

      Alert.alert(
        'Success',
        `Request ${decision} successfully`
      );

      loadRequests();
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const handleAccept = (id) => {
    Alert.alert(
      'Accept Request',
      'Are you sure you want to accept this request?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Accept',
          onPress: () => handleDecision(id, 'accepted'),
        },
      ]
    );
  };

  const handleDecline = (id) => {
    Alert.alert(
      'Decline Request',
      'Are you sure you want to decline this request?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Decline',
          style: 'destructive',
          onPress: () => handleDecision(id, 'declined'),
        },
      ]
    );
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadRequests();
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007aff" />
        <Text>Loading mechanic requests...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Mechanic Requests</Text>

      <Text style={styles.subtitle}>
        Manage your incoming service requests
      </Text>

      <FlatList
        data={requests}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <RequestCard
            request={item}
            onAccept={handleAccept}
            onDecline={handleDecline}
          />
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        }
        ListEmptyComponent={
          <Text style={styles.empty}>
            No mechanic requests available.
          </Text>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#efeff4',
    padding: 16,
  },
  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#1d1d1f',
    marginBottom: 6,
  },
  subtitle: {
    color: '#6e6e73',
    marginBottom: 20,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  empty: {
    textAlign: 'center',
    marginTop: 50,
    color: '#6e6e73',
  },
});

export default MechanicRequestsScreen;
