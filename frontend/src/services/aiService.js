import { api } from "./api.js";
export const getRecommendations = () => api("/ai/recommend");
export const askChatbot = (message) => api("/ai/chat", { method: "POST", body: { message } });
export const getForecast = () => api("/ai/forecast");