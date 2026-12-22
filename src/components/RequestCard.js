import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

import StatusBadge from './StatusBadge';

const RequestCard = ({
  request,
  onAccept,
  onDecline,
  onStart,
  onComplete,
  showActions = true,
  busy = false,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.vehicle}>{request.vehicle_name}</Text>
        <StatusBadge status={request.status} />
      </View>

      <Text style={styles.owner}>
        Owner: {request.owner_name || 'EV Owner'}
      </Text>

      <Text style={styles.problem}>{request.problem_description}</Text>

      <Text style={styles.id}>Request ID: #{request.id}</Text>

      {showActions && request.status === 'pending' && (
        <View style={styles.buttons}>
          <TouchableOpacity
            style={[styles.accept, busy && styles.disabled]}
            disabled={busy}
            onPress={() => onAccept(request.id)}
          >
            <Text style={styles.buttonText}>Accept</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.decline, busy && styles.disabled]}
            disabled={busy}
            onPress={() => onDecline(request.id)}
          >
            <Text style={styles.buttonText}>Decline</Text>
          </TouchableOpacity>
        </View>
      )}

      {showActions && request.status === 'accepted' && onStart && (
        <View style={styles.buttons}>
          <TouchableOpacity
            style={[styles.accept, busy && styles.disabled]}
            disabled={busy}
            onPress={() => onStart(request.id)}
          >
            <Text style={styles.buttonText}>Start Service</Text>
          </TouchableOpacity>
        </View>
      )}

      {showActions && request.status === 'in_progress' && onComplete && (
        <View style={styles.buttons}>
          <TouchableOpacity
            style={[styles.accept, busy && styles.disabled]}
            disabled={busy}
            onPress={() => onComplete(request.id)}
          >
            <Text style={styles.buttonText}>Mark Completed</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    marginBottom: 15,
    borderRadius: 14,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  vehicle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#111827',
  },
  owner: {
    color: '#475569',
    marginBottom: 8,
  },
  problem: {
    color: '#334155',
    fontSize: 14,
    marginBottom: 12,
  },
  id: {
    color: '#94A3B8',
    fontSize: 12,
  },
  buttons: {
    flexDirection: 'row',
    marginTop: 15,
    gap: 10,
  },
  accept: {
    flex: 1,
    backgroundColor: '#16A34A',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  decline: {
    flex: 1,
    backgroundColor: '#DC2626',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  disabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});

export default RequestCard;
