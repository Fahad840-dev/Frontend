import api from './api';

// Register a partner garage (requires active partner account)
export const registerPartnerGarage = (payload) => {
  return api('/partner-matching/garage', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
};

// Toggle garage availability
export const updateGarageAvailability = (isAvailable) => {
  return api('/partner-matching/garage/availability', {
    method: 'PATCH',
    body: JSON.stringify({ is_available: Boolean(isAvailable) }),
  });
};

// Match available partner garages for an existing service issue
export const matchPartnersForIssue = (issueId) => {
  return api(`/partner-matching/issues/${issueId}/match`, {
    method: 'POST',
  });
};

// Get authenticated partner dashboard & incoming requests
export const getPartnerDashboard = () => {
  return api('/partner-matching/dashboard');
};

// Accept or decline a partner request (decision: 'accepted' | 'declined')
export const decidePartnerRequest = (requestId, decision) => {
  const normalized =
    decision === 'Accepted'
      ? 'accepted'
      : decision === 'Rejected' || decision === 'Declined'
      ? 'declined'
      : decision;
  return api(`/partner-matching/requests/${requestId}/decision`, {
    method: 'PATCH',
    body: JSON.stringify({ decision: normalized }),
  });
};

// Update accepted request progress (status: 'in_progress' | 'completed')
export const updatePartnerRequestStatus = (requestId, status) => {
  return api(`/partner-matching/requests/${requestId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
};

// Update partner live GPS coordinates for an active request
export const updatePartnerLocation = (requestId, latitude, longitude) => {
  return api(`/partner-matching/requests/${requestId}/location`, {
    method: 'PATCH',
    body: JSON.stringify({ latitude, longitude }),
  });
};

// Compatibility aliases for existing teammate screens
export const getPartnerRequests = () => getPartnerDashboard();
export const updatePartnerRequest = (requestId, decision) =>
  decidePartnerRequest(requestId, decision);
