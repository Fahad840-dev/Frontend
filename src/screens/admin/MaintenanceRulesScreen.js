import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import PageHeader from '../../components/portal/PageHeader';
import PortalCard from '../../components/portal/PortalCard';

export default function MaintenanceRulesScreen() {
  return (
    <View style={styles.container}>
      <PageHeader
        title="Maintenance Rules"
        subtitle="Review and tune the reminder rules used across EV Care."
      />
      <PortalCard title="Rules editor coming soon">
        <Text style={styles.body}>
          Maintenance rule management for administrators will appear here in an
          upcoming release.
        </Text>
      </PortalCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    color: '#5b6b73',
  },
});
