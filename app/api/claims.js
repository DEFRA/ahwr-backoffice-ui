import wreck from "@hapi/wreck";
import { config } from "../config/index.js";
import { metricsCounter } from "../lib/metrics.js";
import { AGREEMENT_TYPE, CLAIM_TYPE, FLAG, SPECIES } from "../constants/index.js";
import { SEARCH_STATUS } from "../routes/utils/get-claim-status-options.js";

const applicationApiUri = config.get("applicationApiUri");
const apiKeys = config.get("apiKeys");

export async function getClaim(reference, logger) {
  const endpoint = `${applicationApiUri}/claims/${reference}`;
  try {
    const { payload } = await wreck.get(endpoint, {
      json: true,
      headers: { "x-api-key": apiKeys.backofficeUiApiKey },
    });
    return payload;
  } catch (error) {
    logger.error({ error, endpoint });
    throw error;
  }
}

export async function getClaims(searchParameters, limit, offset, sort, logger) {
  const {
    searchText,
    searchType,
    status,
    agreementType,
    dateFrom,
    dateTo,
    species,
    flag,
    claimType,
  } = searchParameters;
  const hasAgreementType = agreementType && agreementType !== AGREEMENT_TYPE.ALL;
  const hasClaimType = claimType && claimType !== CLAIM_TYPE.ALL;
  const hasSpecies = species && species !== SPECIES.ALL;
  const hasFlag = flag && flag !== FLAG.ALL;
  const hasStatus = status && status !== SEARCH_STATUS.ALL;

  const endpoint = `${applicationApiUri}/claims/search`;
  const options = {
    payload: {
      search: { text: searchText, type: searchType },
      limit,
      offset,
      ...(hasAgreementType && { agreementType }),
      ...(hasClaimType && { claimType }),
      ...(dateFrom && { dateFrom }),
      ...(dateTo && { dateTo }),
      sort,
      ...(hasSpecies && { species }),
      ...(hasFlag && { flag }),
      ...(hasStatus && { status }),
    },
    json: true,
    headers: { "x-api-key": apiKeys.backofficeUiApiKey },
  };
  try {
    const { payload } = await wreck.post(endpoint, options);

    return payload;
  } catch (err) {
    logger.error({ err }, "Error fetching claims");
    throw err;
  }
}

export async function updateClaimStatus(reference, user, status, logger, note) {
  const endpoint = `${applicationApiUri}/claims/update-by-reference`;
  const options = {
    payload: {
      reference,
      status,
      user,
      note,
    },
    json: true,
    headers: { "x-api-key": apiKeys.backofficeUiApiKey },
  };
  try {
    const { payload } = await wreck.put(endpoint, options);
    await metricsCounter("claim_status_update");
    return payload;
  } catch (error) {
    logger.error({ error, endpoint });
    throw error;
  }
}

export async function withdrawClaim(reference, user, withdrawal, logger) {
  const endpoint = `${applicationApiUri}/claims/withdraw`;
  const options = {
    payload: {
      reference,
      user,
      ...withdrawal,
    },
    json: true,
    headers: { "x-api-key": apiKeys.backofficeUiApiKey },
  };
  try {
    const { payload } = await wreck.post(endpoint, options);
    await metricsCounter("claim_withdraw");
    return payload;
  } catch (error) {
    logger.error({ error, endpoint });
    throw error;
  }
}

export async function updateClaimData(reference, data, note, name, logger) {
  const endpoint = `${applicationApiUri}/claims/${reference}/data`;

  const options = {
    payload: {
      ...data,
      note,
      user: name,
    },
    headers: { "x-api-key": apiKeys.backofficeUiApiKey },
  };

  try {
    const { payload } = await wreck.put(endpoint, options);
    await metricsCounter("claim_data_update");
    return payload;
  } catch (error) {
    logger.error({ error, endpoint });
    throw error;
  }
}

export async function getClaimHistory(claimRef, logger) {
  const endpoint = `${applicationApiUri}/claims/${claimRef}/history`;
  try {
    const { payload } = await wreck.get(endpoint, {
      json: true,
      headers: { "x-api-key": apiKeys.backofficeUiApiKey },
    });
    return payload;
  } catch (error) {
    logger.error({ error, endpoint });
    throw error;
  }
}

export async function getWithdrawalClaimByReference(reference, logger) {
  const endpoint = `${applicationApiUri}/claims/withdraw-claim-view/${reference}`;
  try {
    const { payload } = await wreck.get(endpoint, {
      json: true,
      headers: { "x-api-key": apiKeys.backofficeUiApiKey },
    });
    return payload;
  } catch (error) {
    logger.error({ error, endpoint });
    throw error;
  }
}

export async function getWithdrawalClaimById(id, logger) {
  const endpoint = `${applicationApiUri}/claims/view-withdraw-claim/${id}`;
  try {
    const { payload } = await wreck.get(endpoint, {
      json: true,
      headers: { "x-api-key": apiKeys.backofficeUiApiKey },
    });
    return payload;
  } catch (error) {
    logger.error({ error, endpoint });
    throw error;
  }
}

export async function processWithdrawClaim(id, reference, user, changeDecision, logger) {
  const endpoint = `${applicationApiUri}/claims/process-withdrawal-claim`;
  const options = {
    payload: {
      id,
      reference,
      user,
      changeDecision,
    },
    json: true,
    headers: { "x-api-key": apiKeys.backofficeUiApiKey },
  };
  try {
    const { payload } = await wreck.put(endpoint, options);
    await metricsCounter("claim_withdraw");
    return payload;
  } catch (error) {
    logger.error({ error, endpoint });
    throw error;
  }
}
