import client, { authParams, unwrap } from "./paidPlanClient";

// POST /renewClientLayerSubscription -> AbroadUser (with subscription histories)
export const recordSubscription = async (payload) =>
  unwrap(await client.post("/renewClientLayerSubscription", payload));

// GET /getAllSubscriptions -> flat list of subscription records, newest first
export const getAllSubscriptions = async () =>
  unwrap(await client.get("/getAllSubscriptions", { params: authParams() }));

// Institutes (users) that a subscription can be recorded for.
export const getInstitutes = async () => unwrap(await client.get("/getAllUsers"));
