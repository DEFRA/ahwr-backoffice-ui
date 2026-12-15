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

export const CHANGELOG_TYPE = Object.freeze({
  ALL: {
    value: "ALL",
    text: "All types of changes",
  },
  CLAIM_WITHDRAWN: {
    value: "CLAIM_WITHDRAWN",
    text: "Claim withdrawn",
  },
  DATE_OF_VISIT_CHANGED: {
    value: "DATE_OF_VISIT_CHANGED",
    text: "Date of visit changed",
  },
  URN_CHANGED: {
    value: "URN_CHANGED",
    text: "URN changed",
  },
});

export const CHANGELOG_STATUS = Object.freeze({
  ALL: {
    value: "ALL",
    text: "All changes",
  },
  PENDING: {
    value: "PENDING",
    text: "Pending changes",
  },
  APPROVED: {
    value: "APPROVED",
    text: "Approved changes",
  },
  REJECTED: {
    value: "REJECTED",
    text: "Rejected changes",
  },
});
