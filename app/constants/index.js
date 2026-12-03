export const PIGS_AND_PAYMENTS_RELEASE_DATE = new Date("2026-01-22T00:00:00");

export const AGREEMENT_TYPE = Object.freeze({
  ALL: "ALL",
  IAHW: "IAHW",
  PBR: "PBR",
});

export const AGREEMENT_STATUS = Object.freeze({
  ALL: "ALL",
  AGREED: "AGREED",
  NOT_AGREED: "NOT_AGREED",
});

export const FLAG = Object.freeze({
  ALL: "ALL",
  FLAGGED: "FLAGGED",
  NOT_FLAGGED: "NOT_FLAGGED",
});

export const CLAIM_TYPE = Object.freeze({
  ALL: "ALL",
  REVIEW: "REVIEW",
  FOLLOW_UP: "FOLLOW_UP",
});

export const SPECIES = Object.freeze({
  ALL: "ALL",
  BEEF: "beef",
  DAIRY: "dairy",
  SHEEP: "sheep",
  PIGS: "pigs",
  POULTRY: "poultry",
});

export const CHANGE_TYPE = Object.freeze({
  ALL: "ALL",
  CLAIM_WITHDRAWN: "CLAIM_WITHDRAWN",
  DATE_OF_VISIT_CHANGED: "DATE_OF_VISIT_CHANGED",
  URN_CHANGED: "URN_CHANGED",
});

export const CHANGE_STATUS = Object.freeze({
  ALL: "ALL",
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
});
