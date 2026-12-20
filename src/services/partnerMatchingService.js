
import api from './api';

// Find matching EV service partners
export const findMatchingPartners = (service, location) => {
  return api(
    `/partners/match?service=${encodeURIComponent(service)}&location=${encodeURIComponent(location)}`
  );
};

// Send a request to a selected partner
export const sendPartnerRequest = (
  customerId,
  partnerId,
  service
) => {
  return api('/requests', {
    method: 'POST',
    body: JSON.stringify({
      customer_id: customerId,
      partner_id: partnerId,
      service,
    }),
  });
};

// Get requests received by a partner
export const getPartnerRequests = (partnerId) => {
  return api(`/partners/${partnerId}/requests`);
};

// Accept or reject a partner request
export const updatePartnerRequest = (requestId, status) => {
  return api(`/requests/${requestId}`, {
    method: 'PATCH',
    body: JSON.stringify({
      status,
    }),
  });
};

// Get customer request history and status
export const getCustomerPartnerRequests = (customerId) => {
  return api(`/customers/${customerId}/requests`);
};
