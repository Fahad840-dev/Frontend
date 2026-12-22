import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { apiRequest } from '../../lib/api';
import { useSessionProfile } from '../../lib/session';
import { matchPartnersForIssue } from '../../services/partnerMatchingService';

const PartnerMatchingScreen = () => {
  const router = useRouter();
  const { profile, loading: profileLoading, error: profileError } =
    useSessionProfile();

  const [issues, setIssues] = useState([]);
  const [issuesLoading, setIssuesLoading] = useState(true);
  const [issuesError, setIssuesError] = useState('');
  const [selectedIssueId, setSelectedIssueId] = useState(null);

  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadIssues = useCallback(async () => {
    setIssuesLoading(true);
    setIssuesError('');
    try {
      const data = await apiRequest('/issues');
      const matchable = (Array.isArray(data) ? data : []).filter(
        (issue) => issue.status === 'open' || issue.status === 'bidding'
      );
      setIssues(matchable);
    } catch (err) {
      setIssuesError(err instanceof Error ? err.message : 'Could not load your service requests.');
    } finally {
      setIssuesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadIssues();
  }, [loadIssues]);

  const selectedIssue =
    issues.find((issue) => issue.id === selectedIssueId) || null;

  const searchPartners = async () => {
    if (!selectedIssue) {
      setError('Select one of your service requests first.');
      return;
    }
    setLoading(true);
    setError('');
    setMessage('');
    setPartners([]);
    try {
      const result = await matchPartnersForIssue(selectedIssue.id);
      const matches = Array.isArray(result.matches) ? result.matches : [];
      setPartners(matches);
      setMessage(
        matches.length > 0
          ? `${matches.length} matching partner(s) found.`
          : result.message || 'No new matching partners found.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not find partners.');
    } finally {
      setLoading(false);
    }
  };

  const renderPartner = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.garage_name?.charAt(0) || 'P'}
          </Text>
        </View>
        <View style={styles.partnerDetails}>
          <Text style={styles.partnerName}>{item.garage_name}</Text>
          <Text style={styles.location}>{item.location}</Text>
        </View>
        <View style={styles.scoreBox}>
          <Text style={styles.score}>{item.match_score}%</Text>
          <Text style={styles.scoreLabel}>Match</Text>
        </View>
      </View>

      <View style={styles.divider} />
      <Text style={styles.info}>Address: {item.address}</Text>
      <Text style={styles.info}>Phone: {item.phone}</Text>
      <Text style={styles.info}>
        Matched service: {selectedIssue?.category || 'N/A'}
      </Text>
    </View>
  );

  if (profileLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#087F5B" />
        <Text>Loading your profile...</Text>
      </View>
    );
  }

  if (profileError || !profile) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{profileError || 'Profile unavailable.'}</Text>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (profile.role !== 'ev_owner') {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          Only EV owner accounts can search for service partners.
        </Text>
        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.heading}>Find EV Partners</Text>
      <Text style={styles.subtitle}>
        Pick one of your open service requests to find matching partner garages.
      </Text>

      <View style={styles.searchCard}>
        <Text style={styles.label}>Your Service Requests</Text>

        {issuesLoading ? (
          <ActivityIndicator color="#087F5B" style={styles.inlineLoader} />
        ) : issuesError ? (
          <Text style={styles.errorText}>{issuesError}</Text>
        ) : issues.length === 0 ? (
          <Text style={styles.emptyText}>
            You have no open service requests. Post a service bid from the dashboard first.
          </Text>
        ) : (
          <View style={styles.issueList}>
            {issues.map((issue) => {
              const selected = issue.id === selectedIssueId;
              return (
                <Pressable
                  key={issue.id}
                  style={[styles.issueRow, selected && styles.issueRowSelected]}
                  onPress={() => {
                    setSelectedIssueId(issue.id);
                    setPartners([]);
                    setMessage('');
                    setError('');
                  }}
                >
                  <View style={[styles.radio, selected && styles.radioSelected]} />
                  <View style={styles.issueInfo}>
                    <Text style={styles.issueTitle}>{issue.title}</Text>
                    <Text style={styles.issueMeta}>
                      {issue.vehicle_name ? `${issue.vehicle_name} · ` : ''}
                      {issue.category} · {issue.location}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.searchButton,
            (!selectedIssue || loading) && styles.disabledButton,
          ]}
          onPress={() => void searchPartners()}
          disabled={!selectedIssue || loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Find Matching Partners</Text>
          )}
        </TouchableOpacity>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {message ? <Text style={styles.message}>{message}</Text> : null}

      <Text style={styles.sectionTitle}>Recommended Partners</Text>

      <FlatList
        data={partners}
        keyExtractor={(item) => String(item.garage_id)}
        renderItem={renderPartner}
        scrollEnabled={false}
        ListEmptyComponent={
          !loading ? (
            <Text style={styles.emptyText}>
              Select a request and search to view matching partners.
            </Text>
          ) : null
        }
      />

      <TouchableOpacity style={styles.secondaryButton} onPress={() => router.back()}>
        <Text style={styles.secondaryButtonText}>Back to Dashboard</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F7F6',
  },
  content: {
    padding: 18,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    backgroundColor: '#F3F7F6',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 10,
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
  searchCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 13,
    marginBottom: 20,
    elevation: 2,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#294638',
    marginBottom: 10,
  },
  inlineLoader: {
    marginVertical: 12,
  },
  issueList: {
    gap: 8,
    marginBottom: 14,
  },
  issueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#DCE6E0',
    borderRadius: 9,
    padding: 11,
  },
  issueRowSelected: {
    borderColor: '#087F5B',
    backgroundColor: '#F0FAF6',
  },
  radio: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#94A3B8',
  },
  radioSelected: {
    borderColor: '#087F5B',
    backgroundColor: '#087F5B',
  },
  issueInfo: {
    flex: 1,
  },
  issueTitle: {
    fontWeight: '600',
    color: '#173D2D',
  },
  issueMeta: {
    marginTop: 2,
    color: '#718078',
    fontSize: 12,
  },
  searchButton: {
    backgroundColor: '#087F5B',
    padding: 14,
    borderRadius: 9,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: '#718078',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  message: {
    color: '#087F5B',
    fontWeight: '600',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#12372A',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 13,
    marginBottom: 14,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#DDF3E8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 20,
    color: '#087F5B',
    fontWeight: 'bold',
  },
  partnerDetails: {
    flex: 1,
    marginLeft: 11,
  },
  partnerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#173D2D',
  },
  location: {
    color: '#718078',
    marginTop: 4,
  },
  scoreBox: {
    backgroundColor: '#E4F5EC',
    padding: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  score: {
    color: '#087F5B',
    fontWeight: 'bold',
    fontSize: 17,
  },
  scoreLabel: {
    color: '#668477',
    fontSize: 11,
  },
  divider: {
    height: 1,
    backgroundColor: '#E9EFEB',
    marginVertical: 13,
  },
  info: {
    color: '#5C6B62',
    marginBottom: 8,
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
  emptyText: {
    textAlign: 'center',
    color: '#87938C',
    marginVertical: 12,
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
});

export default PartnerMatchingScreen;
