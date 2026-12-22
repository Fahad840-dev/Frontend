import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { getOwnerRequests } from '../../services/mechanicRequestService';
import StatusBadge from '../../components/StatusBadge';
import { useSessionProfile } from '../../lib/session';

const STAGES = ['pending', 'accepted', 'in_progress', 'completed'];

const LiveStatusScreen = () => {
  const router = useRouter();
  const { profile, loading: profileLoading, error: profileError, reload } =
    useSessionProfile();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const ownerId = profile?.id ?? null;
  const isOwner = profile?.role === 'ev_owner';

  const loadRequests = useCallback(async () => {
    if (!ownerId || !isOwner) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      setError('');
      const data = await getOwnerRequests(ownerId);
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load requests.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [ownerId, isOwner]);

  useEffect(() => {
    if (!ownerId || !isOwner) return;
    void loadRequests();
    const interval = setInterval(() => {
      void loadRequests();
    }, 5000);
    return () => clearInterval(interval);
  }, [ownerId, isOwner, loadRequests]);

  const getProgress = (status) => {
    if (status === 'declined') return -1;
    return STAGES.indexOf(status);
  };

  const renderRequest = ({ item }) => {
    const progress = getProgress(item.status);
    return (
      <View style={styles.card}>
        <Text style={styles.vehicle}>{item.vehicle_name}</Text>
        <Text style={styles.problem}>{item.problem_description}</Text>
        <Text style={styles.mechanic}>
          Mechanic: {item.mechanic_name || 'Assigned Mechanic'}
        </Text>

        <View style={styles.statusRow}>
          <Text style={styles.label}>Current Status</Text>
          <StatusBadge status={item.status} />
        </View>

        {item.status === 'declined' ? (
          <Text style={styles.declined}>Your request was declined.</Text>
        ) : (
          <View style={styles.timeline}>
            {STAGES.map((stage, index) => {
              const completed = progress >= index;
              return (
                <View key={stage} style={styles.stage}>
                  <View style={[styles.dot, completed && styles.activeDot]} />
                  <Text
                    style={[styles.stageText, completed && styles.activeText]}
                  >
                    {stage === 'in_progress'
                      ? 'In Progress'
                      : stage.charAt(0).toUpperCase() + stage.slice(1)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>
    );
  };

  if (profileLoading || (loading && profile)) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#16A34A" />
        <Text>Loading tracking information...</Text>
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

  if (!isOwner) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          Only EV owner accounts can track mechanic requests.
        </Text>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Service Tracking</Text>
      <Text style={styles.subtitle}>Monitor your mechanic requests.</Text>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={requests}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderRequest}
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
          <Text style={styles.empty}>You have no mechanic requests yet.</Text>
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
  },
  subtitle: {
    color: '#64748B',
    marginTop: 6,
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 14,
    marginBottom: 15,
    elevation: 3,
  },
  vehicle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#0F172A',
    marginBottom: 8,
  },
  problem: {
    color: '#475569',
    marginBottom: 12,
  },
  mechanic: {
    color: '#334155',
    marginBottom: 15,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  label: {
    fontWeight: 'bold',
    color: '#334155',
  },
  timeline: {
    borderLeftWidth: 2,
    borderColor: '#CBD5E1',
    marginLeft: 8,
    paddingLeft: 18,
  },
  stage: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  dot: {
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: '#CBD5E1',
    marginLeft: -26,
  },
  activeDot: {
    backgroundColor: '#16A34A',
  },
  stageText: {
    color: '#94A3B8',
  },
  activeText: {
    color: '#16A34A',
    fontWeight: 'bold',
  },
  declined: {
    color: '#DC2626',
    fontWeight: 'bold',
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
  empty: {
    textAlign: 'center',
    marginTop: 50,
    color: '#64748B',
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
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    padding: 24,
    backgroundColor: '#F1F5F9',
  },
});

export default LiveStatusScreen;
