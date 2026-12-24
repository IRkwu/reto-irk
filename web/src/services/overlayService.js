import { apiRequest } from "./apiClient";

export const overlayService = {
  getOverlay: (challengeId, query) =>
    apiRequest(`/public/challenges/${challengeId}/overlay`, {
      query,
      skipAuth: true,
    }),

  getLayout: (playerId) =>
    apiRequest(`/public/overlay-layouts/${playerId}`, {
      skipAuth: true,
    }),

  listLayouts: () => apiRequest("/overlay-layouts"),

  saveLayout: (playerId, data, options) =>
    apiRequest(`/overlay-layouts/${playerId}`, {
      ...options,
      method: "PUT",
      body: data,
    }),

  testAlert: (playerId, kind) =>
    apiRequest(`/overlay-layouts/${playerId}/test`, {
      method: "POST",
      body: { kind },
    }),
};
