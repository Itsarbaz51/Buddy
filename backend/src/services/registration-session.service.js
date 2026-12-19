import crypto from "crypto";

const sessions = new Map();

export const createRegistrationSession = (session) => {
  const id = crypto.randomUUID();
  sessions.set(id, { ...session, id });
  return sessions.get(id);
};

export const getRegistrationSessionById = (id) => sessions.get(id) || null;

export const getRegistrationSessionByEmail = (email) =>
  [...sessions.values()].find((session) => session.email === email) || null;

export const getRegistrationSessionByMobile = (mobileNumber) =>
  [...sessions.values()].find(
    (session) => session.mobileNumber === mobileNumber
  ) || null;

export const updateRegistrationSession = (id, updates) => {
  const session = sessions.get(id);
  if (!session) return null;
  const updated = { ...session, ...updates };
  sessions.set(id, updated);
  return updated;
};

export const deleteRegistrationSession = (id) => sessions.delete(id);

export const deleteRegistrationSessionsByEmail = (email) => {
  for (const [id, session] of sessions) {
    if (session.email === email) sessions.delete(id);
  }
};
