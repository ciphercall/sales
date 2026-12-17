import axios from "axios";
import ServiceBase from "./ServiceBase";

// GPS data is served by the accounts Laravel backend.
export const GPS_API_BASE_URL = new ServiceBase().baseURL;

const gpsClient = axios.create({
  baseURL: GPS_API_BASE_URL,
  timeout: 35000,
  headers: { Accept: "application/json" },
});

gpsClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  else delete config.headers.Authorization;
  return config;
});

export default gpsClient;
