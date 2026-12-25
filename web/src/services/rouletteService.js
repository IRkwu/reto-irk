import { apiRequest } from "./apiClient";

export const rouletteService = {
  open: (challengeId, roulette) =>
    apiRequest(`/challenges/${challengeId}/roulette/open`, {
      method: "POST",
      body: roulette,
    }),

  roll: (challengeId, roulette) =>
    apiRequest(`/challenges/${challengeId}/roulette/roll`, {
      method: "POST",
      body: roulette,
    }),

  close: (challengeId, id) =>
    apiRequest(`/challenges/${challengeId}/roulette/close`, {
      method: "POST",
      body: { id },
    }),

  assign: (challengeId, data) =>
    apiRequest(`/challenges/${challengeId}/assignments/from-roulette`, {
      method: "POST",
      body: data,
    }),
};
