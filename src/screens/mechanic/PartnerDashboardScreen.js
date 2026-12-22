
import React, { useEffect, useState } from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';

import {
  getPartnerRequests,
  updatePartnerRequest,
} from '../../services/partnerMatchingService';

export default function PartnerDashboardScreen() {

  // Demo partner ID
  const partnerId = 1;

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  // Load incoming requests
  const loadRequests = async () => {
    try {
      setLoading(true);

      const result = await getPartnerRequests();

      setRequests(result.requests || []);

    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRequests();
  }, []);

  // Accept or reject request
  const handleStatus = async (requestId, status) => {
    try {
      setUpdatingId(requestId);

      const result = await updatePartnerRequest(
        requestId,
        status
      );

      Alert.alert(
        'Success',
        result.message || `Request ${status.toLowerCase()} successfully`
      );

      await loadRequests();

    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setUpdatingId(null);
    }
  };

  // Request card
  const renderRequest = ({ item }) => (

    <View style={styles.card}>

      <View style={styles.topRow}>

        <Text style={styles.requestTitle}>
          Request #{item.request_id ?? item.id}
        </Text>

        <Text
          style={[
            styles.status,
            item.status === 'accepted' || item.status === 'Accepted'
              ? styles.accepted
              : item.status === 'declined' || item.status === 'Rejected'
              ? styles.rejected
              : styles.pending,
          ]}
        >
          {item.status}
        </Text>

      </View>

      <View style={styles.divider} />

      <Text style={styles.info}>
        Owner: {item.owner_name || item.customer_id}
      </Text>

      <Text style={styles.info}>
        Service: {item.title || item.category || item.service}
      </Text>

      <Text style={styles.info}>
        Match Score: {item.match_score ?? item.compatibility ?? 0}%
      </Text>

      <Text style={styles.info}>
        Received: {item.created_at || 'Not available'}
      </Text>

      {item.status === 'pending' || item.status === 'Pending' && (

        <View style={styles.buttonRow}>

          <TouchableOpacity
            style={styles.acceptButton}
            disabled={updatingId !== null}
            onPress={() => handleStatus(item.request_id ?? item.id, 'accepted')}
          >
            {updatingId === (item.request_id ?? item.id) ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Accept</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.rejectButton}
            disabled={updatingId !== null}
            onPress={() => handleStatus(item.request_id ?? item.id, 'declined')}
          >
            <Text style={styles.buttonText}>Reject</Text>
          </TouchableOpacity>

        </View>

      )}

    </View>
  );

  return (

    <View style={styles.container}>

      <Text style={styles.heading}>
        Partner Dashboard
      </Text>

      <Text style={styles.subtitle}>
        Manage incoming EV service requests.
      </Text>

      <TouchableOpacity
        style={styles.refreshButton}
        onPress={loadRequests}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          Refresh Requests
        </Text>
      </TouchableOpacity>

      {loading ? (

        <ActivityIndicator
          size="large"
          color="#087F5B"
          style={{ marginTop: 30 }}
        />

      ) : (

        <FlatList
          data={requests}
          keyExtractor={(item) => String(item.request_id ?? item.id)}
          renderItem={renderRequest}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 30 }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              No incoming requests available.
            </Text>
          }
        />

      )}

    </View>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#F3F7F6',
    padding: 18,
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
    marginBottom: 18,
  },

  refreshButton: {
    backgroundColor: '#087F5B',
    padding: 13,
    borderRadius: 9,
    alignItems: 'center',
    marginBottom: 20,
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
  },

  pending: {
    color: '#A56A00',
    backgroundColor: '#FFF2D6',
  },

  accepted: {
    color: '#087F5B',
    backgroundColor: '#DDF3E8',
  },

  rejected: {
    color: '#C03939',
    backgroundColor: '#FCE3E3',
  },

  divider: {
    height: 1,
    backgroundColor: '#E9EFEB',
    marginVertical: 14,
  },

  info: {
    color: '#627168',
    fontSize: 14,
    marginBottom: 9,
  },

  buttonRow: {
    flexDirection: 'row',
    gap: 12,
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

  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  emptyText: {
    textAlign: 'center',
    color: '#87938C',
    marginTop: 30,
  },

});
