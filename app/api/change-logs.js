import wreck from "@hapi/wreck";
import { config } from "../config/index.js";

const applicationApiUri = config.get("applicationApiUri");
const apiKeys = config.get("apiKeys");

export async function getChangeLogs(searchParameters, limit, offset, sort, logger) {
  const { agreementType, changeType, changeStatus } = searchParameters;

  const endpoint = `${applicationApiUri}/changelogs/search`;
  const options = {
    payload: {
      limit,
      offset,
      agreementType,
      changeType,
      changeStatus,
      sort,
    },
    json: true,
    headers: { "x-api-key": apiKeys.backofficeUiApiKey },
  };

  try {
    const { payload } = await wreck.post(endpoint, options);
    return payload;
  } catch (err) {
    logger.error({ err }, "Error fetching changes");
    throw err;
  }
}
