
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const StatusBadge = ({ status }) => {
  const colors = {
    pending: '#F59E0B',
    accepted: '#2563EB',
    declined: '#DC2626',
    in_progress: '#7C3AED',
    completed: '#007aff',
  };

  const labels = {
    pending: 'Pending',
    accepted: 'Accepted',
    declined: 'Declined',
    in_progress: 'In Progress',
    completed: 'Completed',
  };

  const color = colors[status] || '#6e6e73';

  return (
    <View style={[styles.badge, { backgroundColor: color + '20' }]}>
      <Text style={[styles.text, { color }]}>
        {labels[status] || status}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default StatusBadge;
