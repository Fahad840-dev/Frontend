
import React, {
  useState,
  useEffect,
  useCallback,
} from 'react';

import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';

import {
  getOwnerRequests,
} from '../../services/mechanicRequestService';

import StatusBadge from '../../components/StatusBadge';

const OwnerTrackingScreen = ({ route }) => {
  const ownerId = route.params?.ownerId || 1;

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadRequests = useCallback(async () => {
    try {
      const data = await getOwnerRequests(ownerId);
      setRequests(data);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [ownerId]);

  useEffect(() => {
    loadRequests();

    const interval = setInterval(loadRequests, 5000);

    return () => clearInterval(interval);
  }, [loadRequests]);

  const stages = [
    'pending',
    'accepted',
    'in_progress',
    'completed',
  ];

  const getProgress = (status) => {
    if (status === 'declined') return -1;
    return stages.indexOf(status);
  };

  const renderRequest = ({ item }) => {
    const progress = getProgress(item.status);

    return (
      <View style={styles.card}>
        <Text style={styles.vehicle}>
          {item.vehicle_name}
        </Text>

        <Text style={styles.problem}>
          {item.problem_description}
        </Text>

        <Text style={styles.mechanic}>
          Mechanic: {item.mechanic_name || 'Assigned Mechanic'}
        </Text>

        <View style={styles.statusRow}>
          <Text style={styles.label}>Current Status</Text>
          <StatusBadge status={item.status} />
        </View>

        {item.status === 'declined' ? (
          <Text style={styles.declined}>
            Your request was declined.
          </Text>
        ) : (
          <View style={styles.timeline}>
            {stages.map((stage, index) => {
              const completed = progress >= index;

              return (
                <View key={stage} style={styles.stage}>
                  <View
                    style={[
                      styles.dot,
                      completed && styles.activeDot,
                    ]}
                  />

                  <Text
                    style={[
                      styles.stageText,
                      completed && styles.activeText,
                    ]}
                  >
                    {stage === 'in_progress'
                      ? 'In Progress'
                      : stage.charAt(0).toUpperCase() +
                        stage.slice(1)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007aff" />
        <Text>Loading tracking information...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Service Tracking</Text>

      <Text style={styles.subtitle}>
        Monitor your mechanic requests.
      </Text>

      <FlatList
        data={requests}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderRequest}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadRequests();
            }}
          />
        }
        ListEmptyComponent={
          <Text style={styles.empty}>
            You have no mechanic requests yet.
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
  },
  subtitle: {
    color: '#6e6e73',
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
    color: '#1d1d1f',
    marginBottom: 8,
  },
  problem: {
    color: '#636366',
    marginBottom: 12,
  },
  mechanic: {
    color: '#3a3a3c',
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
    color: '#3a3a3c',
  },
  timeline: {
    borderLeftWidth: 2,
    borderColor: '#c7c7cc',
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
    backgroundColor: '#c7c7cc',
    marginLeft: -26,
  },
  activeDot: {
    backgroundColor: '#007aff',
  },
  stageText: {
    color: '#aaaaaa',
  },
  activeText: {
    color: '#007aff',
    fontWeight: 'bold',
  },
  declined: {
    color: '#DC2626',
    fontWeight: 'bold',
  },
  empty: {
    textAlign: 'center',
    marginTop: 50,
    color: '#6e6e73',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
});

export default OwnerTrackingScreen;
