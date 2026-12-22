import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import PageHeader from '../../components/portal/PageHeader';
import PortalCard from '../../components/portal/PortalCard';

export default function StationOperatorScreen() {
  return (
    <View style={styles.container}>
      <PageHeader
        title="My Station"
        subtitle="Manage your charging and battery swapping station listing."
      />
      <PortalCard title="Station tools coming soon">
        <Text style={styles.body}>
          Station details, charger availability and swap queue management will
          appear here in an upcoming release.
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
