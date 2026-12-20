
import api from './api';

// Create a new mechanic request
export const createMechanicRequest = (requestData) => {
  return api('/mechanic-requests/', {
    method: 'POST',
    body: JSON.stringify(requestData),
  });
};

// Get requests received by mechanic
export const getMechanicRequests = (mechanicId) => {
  return api(`/mechanic-requests/mechanic/${mechanicId}`);
};

// Get requests sent by owner
export const getOwnerRequests = (ownerId) => {
  return api(`/mechanic-requests/owner/${ownerId}`);
};

// Accept or decline a request
export const respondToRequest = (
  requestId,
  mechanicId,
  decision
) => {
  return api(`/mechanic-requests/${requestId}/decision`, {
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
  return api(`/mechanic-requests/${requestId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({
      mechanic_id: mechanicId,
      status,
    }),
  });
};
