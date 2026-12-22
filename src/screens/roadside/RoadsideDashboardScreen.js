import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import PageHeader from '../../components/portal/PageHeader';
import PortalCard from '../../components/portal/PortalCard';

export default function RoadsideDashboardScreen() {
  return (
    <View style={styles.container}>
      <PageHeader
        title="Roadside Dispatch"
        subtitle="Accept nearby emergency assistance and towing jobs."
      />
      <PortalCard title="Dispatch board coming soon">
        <Text style={styles.body}>
          Live emergency requests, navigation and job status updates will appear
          here in an upcoming release.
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
