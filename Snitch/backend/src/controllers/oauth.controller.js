// "Connect your store" for third-party apps (OAuth 2.0 authorization-code flow).
//
// 1. The app sends the seller to  {store}/integrations/authorize?client_id&redirect_uri&state
// 2. The seller signs in and clicks Allow  → POST /api/integrations/oauth/authorize
// 3. Snitch redirects back with a single-use code (valid 5 minutes)
// 4. The app's server exchanges it         → POST /api/integrations/oauth/token
//    and receives an integration API key for that seller.
import crypto from "crypto";
import OAuthAppModel from "../models/oauthApp.model.js";
import OAuthCodeModel from "../models/oauthCode.model.js";
import IntegrationModel from "../models/integration.model.js";
import { config } from "../config/config.js";
import {
  hashIntegrationApiKey,
  integrationKeyLookup,
  issueIntegrationKey,
  randomToken,
  verifyIntegrationApiKey,
} from "../services/integrationKey.services.js";

const CODE_TTL_MS = 5 * 60 * 1000;

export const OAUTH_SCOPES = [
  "View your store's products",
  "Create new products with images",
  "Edit prices, details, stock and status",
  "Delete products",
];

const fail = (res, status, error, description) => res.status(status).json({ error, error_description: description });

async function findApp(clientId, redirectUri) {
  if (typeof clientId !== "string" || typeof redirectUri !== "string") return null;
  const app = await OAuthAppModel.findOne({ clientId, active: true });
  if (!app || !app.redirectUris.includes(redirectUri)) return null;
  return app;
}

function withParams(uri, params) {
  const url = new URL(uri);
  Object.entries(params).forEach(([k, v]) => v !== undefined && v !== "" && url.searchParams.set(k, v));
  return url.toString();
}

/** Public: what the consent page shows. Redirect URI must be registered, or nothing is revealed. */
export async function getAuthorizeInfo(req, res) {
  const app = await findApp(req.query.client_id, req.query.redirect_uri);
  if (!app) return fail(res, 400, "invalid_client", "Unknown app or redirect address");
  return res.json({ app: { name: app.name, website: app.website }, store: config.STORE_NAME, scopes: OAUTH_SCOPES });
}

/** Seller clicked Allow or Cancel. Returns where the browser should go next. */
export async function authorize(req, res) {
  const { client_id: clientId, redirect_uri: redirectUri, state, approve } = req.body || {};
  const app = await findApp(clientId, redirectUri);
  if (!app) return fail(res, 400, "invalid_client", "Unknown app or redirect address");
  if (typeof state !== "string" || state.length < 16 || state.length > 200) {
    return fail(res, 400, "invalid_request", "Missing or invalid state");
  }

  if (approve !== true) {
    return res.json({ redirectTo: withParams(redirectUri, { error: "access_denied", state }) });
  }

  const code = randomToken("sc_", 32);
  await OAuthCodeModel.create({
    codeHash: integrationKeyLookup(code),
    appId: app._id,
    sellerId: req.user._id,
    redirectUri,
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
  });
  return res.json({ redirectTo: withParams(redirectUri, { code, state }) });
}

/** Server-to-server: the app trades the code (plus its secret) for the seller's API key. */
export async function token(req, res) {
  if (config.NODE_ENV === "production" && req.secure !== true) return fail(res, 400, "invalid_request", "HTTPS is required");

  const body = req.body || {};
  const { grant_type: grantType, code, redirect_uri: redirectUri, client_id: clientId, client_secret: clientSecret } = body;
  if (grantType !== "authorization_code") return fail(res, 400, "unsupported_grant_type", "Only authorization_code is supported");
  if ([code, redirectUri, clientId, clientSecret].some((v) => typeof v !== "string" || !v)) {
    return fail(res, 400, "invalid_request", "code, redirect_uri, client_id and client_secret are required");
  }

  const app = await OAuthAppModel.findOne({ clientId, active: true }).select("+clientSecretHash +clientSecretSalt");
  if (!app || !(await verifyIntegrationApiKey(clientSecret, app.clientSecretHash, app.clientSecretSalt))) {
    return fail(res, 401, "invalid_client", "Client authentication failed");
  }

  // Atomically consume the code so it can never be used twice.
  const grant = await OAuthCodeModel.findOneAndUpdate(
    { codeHash: integrationKeyLookup(code), used: false, expiresAt: { $gt: new Date() } },
    { $set: { used: true } },
  );
  if (!grant || !grant.appId.equals(app._id) || grant.redirectUri !== redirectUri) {
    return fail(res, 400, "invalid_grant", "The code is invalid, expired or already used");
  }

  const { apiKey } = await issueIntegrationKey(IntegrationModel, { ownerId: grant.sellerId, name: app.name, appId: app._id });
  return res.json({
    access_token: apiKey,
    token_type: "Bearer",
    store: { name: config.STORE_NAME, apiBase: "/api/integrations/v1" },
  });
}

/** Seller dashboard: apps connected to this seller's store. */
export async function listConnections(req, res) {
  const items = await IntegrationModel.find({ ownerId: req.user._id }).populate("appId", "name website").sort({ updatedAt: -1 });
  return res.json({
    connections: items.map((i) => ({
      id: i._id,
      name: i.appId?.name || i.name,
      website: i.appId?.website,
      active: i.active,
      lastUsedAt: i.lastUsedAt,
      connectedAt: i.updatedAt,
    })),
  });
}

/** Seller dashboard: disconnect an app. Its key stops working immediately. */
export async function revokeConnection(req, res) {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(404).json({ message: "Connection not found" });
  const removed = await IntegrationModel.findOneAndDelete({ _id: req.params.id, ownerId: req.user._id });
  if (!removed) return res.status(404).json({ message: "Connection not found" });
  return res.json({ message: `${removed.name} disconnected` });
}

/** Creates a registered app; used by the `integration:app` CLI. Returns the secret once. */
export async function registerApp({ name, website, redirectUris }) {
  const clientSecret = randomToken("scs_", 32);
  const { hash, salt } = await hashIntegrationApiKey(clientSecret);
  const app = await OAuthAppModel.findOneAndUpdate(
    { name },
    {
      $set: { website, redirectUris, clientSecretHash: hash, clientSecretSalt: salt, active: true },
      $setOnInsert: { name, clientId: `snitch_app_${crypto.randomBytes(12).toString("hex")}` },
    },
    { upsert: true, returnDocument: "after" },
  );
  return { clientId: app.clientId, clientSecret };
}
