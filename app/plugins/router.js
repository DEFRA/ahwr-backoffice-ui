import { accessibilityRoute } from "../routes/accessibility.js";
import { accountRoute } from "../routes/account.js";
import { agreementRoutes } from "../routes/agreement.js";
import { agreementsRoutes } from "../routes/agreements.js";
import { approveApplicationClaimRoute } from "../routes/approve-application-claim.js";
import { assetsRoute } from "../routes/assets.js";
import { authenticateRoute } from "../routes/authenticate.js";
import { changeLogsRoutes } from "../routes/change-logs.js";
import { claimsDataRoutes } from "../routes/claims-data.js";
import { claimsRoutes } from "../routes/claims.js";
import { devAuthRoute } from "../routes/dev-auth.js";
import { flagsRoutes } from "../routes/flags.js";
import { healthRoute } from "../routes/health.js";
import { homeRoute } from "../routes/home.js";
import { loginRoute } from "../routes/login.js";
import { logOutRoute } from "../routes/logout.js";
import { moveToInCheckRoute } from "../routes/move-to-in-check.js";
import { privacyPolicyRoute } from "../routes/privacy-policy.js";
import { recommendToPayRoute } from "../routes/recommend-to-pay.js";
import { recommendToRejectRoute } from "../routes/recommend-to-reject.js";
import { rejectApplicationClaimRoute } from "../routes/reject-application-claim.js";
import { updateStatusRoute } from "../routes/update-status.js";
import { viewAgreementRoute } from "../routes/view-agreement.js";
import { viewClaimRoute } from "../routes/view-claim.js";
import { withdrawalClaimRoutes } from "../routes/withdrawal-claim.js";
import { updateEligiblePiiRedactionRoute } from "../routes/agreements-eligible-pii-redaction.js";
import { missingPagesRoute } from "../routes/missing-routes.js";
import { config } from "../config/index.js";
import { supportRoutes } from "../routes/support/support-routes.js";

const routes = [
  accessibilityRoute,
  accountRoute,
  ...agreementRoutes,
  ...agreementsRoutes,
  approveApplicationClaimRoute,
  assetsRoute,
  authenticateRoute,
  ...changeLogsRoutes,
  ...claimsDataRoutes,
  ...claimsRoutes,
  ...flagsRoutes,
  ...supportRoutes,
  healthRoute,
  homeRoute,
  loginRoute,
  logOutRoute,
  moveToInCheckRoute,
  privacyPolicyRoute,
  recommendToPayRoute,
  recommendToRejectRoute,
  rejectApplicationClaimRoute,
  updateStatusRoute,
  viewAgreementRoute,
  viewClaimRoute,
  ...withdrawalClaimRoutes,
  updateEligiblePiiRedactionRoute,
  missingPagesRoute,
];

const getRoutes = () => {
  if (!config.get("auth.enabled") || config.get("perfTestEnabled")) {
    return routes.concat(devAuthRoute);
  }

  return routes;
};

export const routerPlugin = {
  plugin: {
    name: "router",
    register: (server, _) => {
      server.route(getRoutes());
    },
  },
};
