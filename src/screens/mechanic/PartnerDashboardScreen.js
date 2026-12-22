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
import * as Location from 'expo-location';

import { ApiError } from '../../lib/api';
import {
  decidePartnerRequest,
  getPartnerDashboard,
  updateGarageAvailability,
  updatePartnerLocation,
  updatePartnerRequestStatus,
} from '../../services/partnerMatchingService';

const PartnerDashboardScreen = () => {
  const router = useRouter();
  const [garage, setGarage] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [needGarage, setNeedGarage] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [availabilityBusy, setAvailabilityBusy] = useState(false);
  const [locationBusyId, setLocationBusyId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const result = await getPartnerDashboard();
      setGarage(result.garage || null);
      setRequests(Array.isArray(result.requests) ? result.requests : []);
      setNeedGarage(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setNeedGarage(true);
        setGarage(null);
        setRequests([]);
      } else {
        setError(err instanceof Error ? err.message : 'Could not load dashboard.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const toggleAvailability = async () => {
    if (!garage) return;
    setAvailabilityBusy(true);
    setError('');
    setNotice('');
    try {
      await updateGarageAvailability(!garage.is_available);
      await loadDashboard();
      setNotice(
        !garage.is_available
          ? 'Your garage is now available for new requests.'
          : 'Your garage is now marked unavailable.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update availability.');
    } finally {
      setAvailabilityBusy(false);
    }
  };

  const handleDecision = async (requestId, decision) => {
    try {
      setUpdatingId(requestId);
      setError('');
      setNotice('');
      await decidePartnerRequest(requestId, decision);
      await loadDashboard();
      setNotice(`Request ${decision} successfully.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update request.');
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmDecision = (requestId, decision) => {
    Alert.alert(
      `${decision === 'accepted' ? 'Accept' : 'Decline'} Request`,
      `Are you sure you want to ${decision} this request?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: decision === 'accepted' ? 'Accept' : 'Decline',
          style: decision === 'declined' ? 'destructive' : 'default',
          onPress: () => void handleDecision(requestId, decision),
        },
      ]
    );
  };

  const handleStatus = async (requestId, status) => {
    try {
      setUpdatingId(requestId);
      setError('');
      setNotice('');
      await updatePartnerRequestStatus(requestId, status);
      await loadDashboard();
      setNotice(`Request marked ${status.replace('_', ' ')}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const shareLocation = async (requestId) => {
    try {
      setLocationBusyId(requestId);
      setError('');
      setNotice('');
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setError('Location permission is required to share live tracking.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({});
      await updatePartnerLocation(
        requestId,
        position.coords.latitude,
        position.coords.longitude
      );
      setNotice('Live location sent to the EV owner.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not share location.');
    } finally {
      setLocationBusyId(null);
    }
  };

  const renderRequest = ({ item }) => {
    const requestId = item.request_id;
    const isUpdating = updatingId === requestId;
    const statusColors = {
      pending: ['#A56A00', '#FFF2D6'],
      accepted: ['#087F5B', '#DDF3E8'],
      declined: ['#C03939', '#FCE3E3'],
      in_progress: ['#075985', '#E0F2FE'],
      completed: ['#166534', '#DCFCE7'],
    };
    const [statusColor, statusBg] = statusColors[item.status] || ['#475569', '#E2E8F0'];

    return (
      <View style={styles.card}>
        <View style={styles.topRow}>
          <Text style={styles.requestTitle}>Request #{requestId}</Text>
          <Text style={[styles.status, { color: statusColor, backgroundColor: statusBg }]}>
            {item.status}
          </Text>
        </View>

        <View style={styles.divider} />

        <Text style={styles.info}>Owner: {item.owner_name}</Text>
        {item.owner_phone ? (
          <Text style={styles.info}>Owner phone: {item.owner_phone}</Text>
        ) : null}
        <Text style={styles.info}>Service: {item.title}</Text>
        <Text style={styles.info}>Category: {item.category}</Text>
        <Text style={styles.info}>Location: {item.location}</Text>
        {item.description ? (
          <Text style={styles.info}>Details: {item.description}</Text>
        ) : null}
        <Text style={styles.info}>Match Score: {item.match_score ?? 0}%</Text>
        <Text style={styles.info}>
          Received: {item.created_at ? new Date(item.created_at).toLocaleString() : 'Not available'}
        </Text>

        {item.status === 'pending' && (
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.acceptButton, isUpdating && styles.disabledButton]}
              disabled={updatingId !== null}
              onPress={() => confirmDecision(requestId, 'accepted')}
            >
              <Text style={styles.buttonText}>
                {isUpdating ? 'Updating...' : 'Accept'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.rejectButton, isUpdating && styles.disabledButton]}
              disabled={updatingId !== null}
              onPress={() => confirmDecision(requestId, 'declined')}
            >
              <Text style={styles.buttonText}>Reject</Text>
            </TouchableOpacity>
          </View>
        )}

        {item.status === 'accepted' && (
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.acceptButton, isUpdating && styles.disabledButton]}
              disabled={updatingId !== null}
              onPress={() => void handleStatus(requestId, 'in_progress')}
            >
              <Text style={styles.buttonText}>
                {isUpdating ? 'Updating...' : 'Start Service'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.locationButton, (locationBusyId !== null || item.status !== 'accepted') && styles.disabledButton]}
              disabled={locationBusyId !== null}
              onPress={() => void shareLocation(requestId)}
            >
              <Text style={styles.buttonText}>
                {locationBusyId === requestId ? 'Sending...' : 'Share Location'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {item.status === 'in_progress' && (
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.acceptButton, isUpdating && styles.disabledButton]}
              disabled={updatingId !== null}
              onPress={() => void handleStatus(requestId, 'completed')}
            >
              <Text style={styles.buttonText}>
                {isUpdating ? 'Updating...' : 'Mark Completed'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.locationButton, locationBusyId !== null && styles.disabledButton]}
              disabled={locationBusyId !== null}
              onPress={() => void shareLocation(requestId)}
            >
              <Text style={styles.buttonText}>
                {locationBusyId === requestId ? 'Sending...' : 'Share Location'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#087F5B" />
        <Text>Loading partner dashboard...</Text>
      </View>
    );
  }

  if (needGarage) {
    return (
      <View style={styles.center}>
        <Text style={styles.heading}>Partner Dashboard</Text>
        <Text style={styles.emptyText}>
          Please register your garage first to start receiving EV service requests.
        </Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push('/partner-garage')}
        >
          <Text style={styles.buttonText}>Register Garage</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => void loadDashboard()}>
          <Text style={styles.secondaryButtonText}>I already registered - Refresh</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Back to Dashboard</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Partner Dashboard</Text>
      <Text style={styles.subtitle}>Manage incoming EV service requests.</Text>

      {garage ? (
        <View style={styles.garageCard}>
          <Text style={styles.garageName}>{garage.garage_name}</Text>
          <Text style={styles.garageMeta}>{garage.location}</Text>
          <Text style={styles.garageMeta}>
            Status: {garage.is_available ? 'Available' : 'Unavailable'}
          </Text>
          <TouchableOpacity
            style={[
              styles.availabilityButton,
              !garage.is_available && styles.availabilityButtonOff,
              availabilityBusy && styles.disabledButton,
            ]}
            disabled={availabilityBusy}
            onPress={() => void toggleAvailability()}
          >
            <Text style={styles.buttonText}>
              {availabilityBusy
                ? 'Updating...'
                : garage.is_available
                ? 'Mark Unavailable'
                : 'Mark Available'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => void loadDashboard()}>
            <Text style={styles.secondaryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <TouchableOpacity
        style={[styles.refreshButton, refreshing && styles.disabledButton]}
        onPress={() => {
          setRefreshing(true);
          void loadDashboard();
        }}
        disabled={refreshing}
      >
        <Text style={styles.buttonText}>
          {refreshing ? 'Refreshing...' : 'Refresh Requests'}
        </Text>
      </TouchableOpacity>

      <FlatList
        data={requests}
        keyExtractor={(item) => String(item.request_id)}
        renderItem={renderRequest}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 30 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadDashboard();
            }}
          />
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>No incoming requests available.</Text>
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
    backgroundColor: '#F3F7F6',
    padding: 18,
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
    marginTop: 6,
    marginBottom: 16,
  },
  garageCard: {
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 13,
    marginBottom: 16,
    elevation: 2,
  },
  garageName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#173D2D',
  },
  garageMeta: {
    color: '#627168',
    marginTop: 4,
  },
  availabilityButton: {
    backgroundColor: '#087F5B',
    padding: 11,
    borderRadius: 9,
    alignItems: 'center',
    marginTop: 12,
  },
  availabilityButtonOff: {
    backgroundColor: '#A56A00',
  },
  refreshButton: {
    backgroundColor: '#087F5B',
    padding: 13,
    borderRadius: 9,
    alignItems: 'center',
    marginBottom: 16,
  },
  disabledButton: {
    opacity: 0.55,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 17,
    borderRadius: 13,
    marginBottom: 15,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  requestTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#173D2D',
  },
  status: {
    fontWeight: 'bold',
    padding: 7,
    borderRadius: 7,
    overflow: 'hidden',
    textTransform: 'capitalize',
  },
  divider: {
    height: 1,
    backgroundColor: '#E9EFEB',
    marginVertical: 14,
  },
  info: {
    color: '#627168',
    fontSize: 14,
    marginBottom: 7,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  acceptButton: {
    flex: 1,
    backgroundColor: '#087F5B',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
  },
  rejectButton: {
    flex: 1,
    backgroundColor: '#D94848',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
  },
  locationButton: {
    flex: 1,
    backgroundColor: '#2563EB',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#087F5B',
    paddingHorizontal: 22,
    paddingVertical: 14,
    borderRadius: 9,
    alignItems: 'center',
  },
  secondaryButton: {
    padding: 13,
    borderRadius: 9,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignSelf: 'stretch',
  },
  secondaryButtonText: {
    color: '#334155',
    fontWeight: '600',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    gap: 8,
  },
  errorText: {
    color: '#B91C1C',
  },
  notice: {
    color: '#087F5B',
    fontWeight: '600',
    marginBottom: 12,
  },
  emptyText: {
    textAlign: 'center',
    color: '#87938C',
    marginVertical: 16,
  },
});

export default PartnerDashboardScreen;
