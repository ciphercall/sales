export function reportErrorMessage(error) {
  const status = error?.response?.status;
  if (status === 401) {
    return "GPS report authorization failed (401). The transport API did not accept your current login session.";
  }
  if (status === 403) {
    return "GPS report access denied (403). Your account needs permission to view transport GPS reports.";
  }
  if (status === 404) {
    return "GPS report endpoint was not found (404). Check the configured transport API address.";
  }
  if (error?.code === "ECONNABORTED" || error?.code === "ETIMEDOUT") {
    return "The GPS report request timed out. Please refresh to try again.";
  }
  if (!error?.response) {
    return "Unable to connect to the transport GPS API. Check the network connection and the API's CORS/HTTPS configuration.";
  }
  return `Unable to load the GPS report${status ? ` (HTTP ${status})` : ""}. Please refresh to try again.`;
}
