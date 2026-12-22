import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import RequestCard from '../../components/RequestCard';
import {
  getMechanicRequests,
  respondToRequest,
  updateServiceStatus,
} from '../../services/mechanicRequestService';
import { useSessionProfile } from '../../lib/session';

const MechanicRequestsScreen = () => {
  const router = useRouter();
  const { profile, loading: profileLoading, error: profileError, reload } =
    useSessionProfile();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const mechanicId = profile?.id ?? null;
  const isMechanic = profile?.role === 'mechanic';

  const loadRequests = useCallback(async () => {
    if (!mechanicId || !isMechanic) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      setError('');
      const data = await getMechanicRequests(mechanicId);
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load requests.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [mechanicId, isMechanic]);

  useEffect(() => {
    if (!mechanicId || !isMechanic) return;
    void loadRequests();
    const interval = setInterval(() => {
      void loadRequests();
    }, 5000);
    return () => clearInterval(interval);
  }, [mechanicId, isMechanic, loadRequests]);

  const handleDecision = async (requestId, decision) => {
    if (!mechanicId) return;
    try {
      setBusy(true);
      setError('');
      await respondToRequest(requestId, mechanicId, decision);
      await loadRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update request.');
    } finally {
      setBusy(false);
    }
  };

  const handleStatus = async (requestId, status) => {
    if (!mechanicId) return;
    try {
      setBusy(true);
      setError('');
      await updateServiceStatus(requestId, mechanicId, status);
      await loadRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update status.');
    } finally {
      setBusy(false);
    }
  };

  const confirmDecision = (id, decision) => {
    const label = decision === 'accepted' ? 'Accept' : 'Decline';
    Alert.alert(
      `${label} Request`,
      `Are you sure you want to ${decision === 'accepted' ? 'accept' : 'decline'} this request?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: label,
          style: decision === 'declined' ? 'destructive' : 'default',
          onPress: () => void handleDecision(id, decision),
        },
      ]
    );
  };

  if (profileLoading || (loading && profile)) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#16A34A" />
        <Text>Loading mechanic requests...</Text>
      </View>
    );
  }

  if (profileError || !profile) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{profileError || 'Profile unavailable.'}</Text>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => void reload()}>
          <Text style={styles.secondaryButtonText}>Try Again</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!isMechanic) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          Only mechanic accounts can view incoming mechanic requests.
        </Text>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Mechanic Requests</Text>
      <Text style={styles.subtitle}>Manage your incoming service requests</Text>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={requests}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <RequestCard
            request={item}
            busy={busy}
            onAccept={(id) => confirmDecision(id, 'accepted')}
            onDecline={(id) => confirmDecision(id, 'declined')}
            onStart={(id) => void handleStatus(id, 'in_progress')}
            onComplete={(id) => void handleStatus(id, 'completed')}
          />
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadRequests();
            }}
          />
        }
        ListEmptyComponent={
          <Text style={styles.empty}>No mechanic requests available.</Text>
        }
      />

      <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
        <Text style={styles.secondaryButtonText}>Back to Dashboard</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    padding: 16,
  },
  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 6,
  },
  subtitle: {
    color: '#64748B',
    marginBottom: 20,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    padding: 24,
    backgroundColor: '#F1F5F9',
  },
  empty: {
    textAlign: 'center',
    marginTop: 50,
    color: '#64748B',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  errorText: {
    color: '#B91C1C',
    marginBottom: 8,
  },
  secondaryButton: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    marginTop: 8,
  },
  secondaryButtonText: {
    color: '#334155',
    fontWeight: '600',
  },
});

export default MechanicRequestsScreen;
