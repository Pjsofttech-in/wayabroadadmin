import client, { authParams, unwrap } from "./paidPlanClient";

// ---- Additional Feature master ----
export const getAllFeatures = async () => unwrap(await client.get("/getAllLayerAddFeature"));
export const createFeature = async (name) => unwrap(await client.post("/additionalLayerFeature", { name }));
export const updateFeature = async (id, name) => unwrap(await client.put(`/updateLayerAddFeature/${id}`, { name }));
export const deleteFeature = async (id) => unwrap(await client.delete(`/deleteLayerAddFeature/${id}`));

// ---- Features of one plan ----
// Returns [{ planId, planName, addFeatureId, addFeatureName, enabled }].
// (The plan DTO itself only carries feature names, without ids, so the detail page uses this.)
export const getFeaturesByPlanId = async (planId) =>
  unwrap(await client.get(`/getAdditionalFeatureByPlanId/${planId}`));

// Single write path for every feature change (assign, enable/disable, remove). The backend
// makes the plan's features exactly match the map { "<featureId>": enabled } in one
// transaction and checks the caller's permission, so partial updates cannot drift.
export const syncPlanFeatures = async (planId, featureEnableMap) =>
  unwrap(await client.put("/updateAdditionalFeatureToAbroadPlan", { planId, featureEnableMap }, { params: authParams() }));
