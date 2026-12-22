import { apiRequest } from '../lib/api';

// Create a new mechanic request
export const createMechanicRequest = (requestData) => {
  return apiRequest('/mechanic-requests/', {
    method: 'POST',
    body: JSON.stringify(requestData),
  });
};

// List active mechanics so an owner can choose a recipient
export const getMechanics = () => {
  return apiRequest('/mechanic-requests/mechanics');
};

// Get requests received by mechanic
export const getMechanicRequests = (mechanicId) => {
  return apiRequest(`/mechanic-requests/mechanic/${mechanicId}`);
};

// Get requests sent by owner
export const getOwnerRequests = (ownerId) => {
  return apiRequest(`/mechanic-requests/owner/${ownerId}`);
};

// Accept or decline a request
export const respondToRequest = (
  requestId,
  mechanicId,
  decision
) => {
  return apiRequest(`/mechanic-requests/${requestId}/decision`, {
    method: 'PATCH',
    body: JSON.stringify({
      mechanic_id: mechanicId,
      decision,
    }),
  });
};

// Update service status
export const updateServiceStatus = (
  requestId,
  mechanicId,
  status
) => {
  return apiRequest(`/mechanic-requests/${requestId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({
      mechanic_id: mechanicId,
      status,
    }),
  });
};
