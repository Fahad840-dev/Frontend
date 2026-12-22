import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import PageHeader from '../../components/portal/PageHeader';
import PortalCard from '../../components/portal/PortalCard';

export default function PricingScreen() {
  return (
    <View style={styles.container}>
      <PageHeader
        title="Pricing"
        subtitle="Set your labour rate, call-out fee and common service prices."
      />
      <PortalCard title="Pricing tools coming soon">
        <Text style={styles.body}>
          Pricing profiles and service price lists will appear here in an
          upcoming release, powering instant cost estimates for EV owners.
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
