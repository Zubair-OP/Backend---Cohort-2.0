# CampaignForge integration

This document describes the server-to-server integration between CampaignForge and Snitch.
The integration uses a bearer API key and only accepts multipart image uploads in the MVP.

## Configure the integration

Set these backend variables:

```env
STORE_NAME=Snitch
INTEGRATION_ADMIN_EMAIL=admin-seller@example.com
INTEGRATION_API_VERSION=v1
```

`INTEGRATION_ADMIN_EMAIL` must belong to an existing Snitch seller account. Never put the
generated key in frontend code, source control, or logs.

Generate or rotate a key from the backend directory:

```bash
npm run integration:key -- generate --owner-email=admin-seller@example.com
npm run integration:key -- regenerate --owner-email=admin-seller@example.com
npm run integration:key -- revoke --owner-email=admin-seller@example.com
npm run integration:key -- activate --owner-email=admin-seller@example.com
```

The generate/regenerate command prints the key once. Store it in the dashboard's server-side
secret manager. HTTP responses never contain API keys.

The seller email must also match `INTEGRATION_ADMIN_EMAIL` to use the management status and
activate/revoke endpoints. Key regeneration is intentionally a backend CLI operation so the
new secret is printed only once and is never returned by an HTTP response:

```bash
npm run integration:key -- regenerate --owner-email=admin-seller@example.com
```

## Authentication

Send this header on every integration API request:

```http
Authorization: Bearer YOUR_API_KEY
```

Use HTTPS in production. Requests are rate limited to 60 requests per minute per client.

## Endpoints

Base URL: `https://your-snitch-host.example/api/integrations/v1`

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Test authentication and connection |
| POST | `/products` | Create a draft or explicitly published product |
| PATCH | `/products/:id` | Update supported product fields or append images |
| GET | `/products/:id` | Fetch an integration-owned product |
| GET | `/products?page=1&limit=20&search=watch&status=draft` | List integration-owned products |

Management endpoints use the existing seller session and configured administrator email:

```text
GET  /api/integrations/admin/key/status
POST /api/integrations/admin/key/activate
POST /api/integrations/admin/key/revoke
```

## Health check

```bash
curl https://your-snitch-host.example/api/integrations/v1/health \
  -H "Authorization: Bearer YOUR_API_KEY"
```

Response:

```json
{
  "success": true,
  "message": "Connection successful",
  "errors": [],
  "data": {
    "storeName": "Snitch",
    "connectionStatus": "connected",
    "apiVersion": "v1"
  }
}
```

## Create a product

Creation requires an `Idempotency-Key` (a unique value per create attempt) and one to seven
JPG, PNG, GIF, or WEBP files. The default status is `draft`; send `published` only after
the user has approved the content.

```bash
curl -X POST https://your-snitch-host.example/api/integrations/v1/products \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Idempotency-Key: campaignforge-product-123-v1" \
  -F "title=Classic Watch" \
  -F "description=A durable everyday watch with a polished metal finish." \
  -F "priceAmount=4990" \
  -F "priceCurrency=PKR" \
  -F "category=shirts" \
  -F "sku=WATCH-123" \
  -F "stock=25" \
  -F "status=published" \
  -F "seoTitle=Classic Watch" \
  -F "seoDescription=Shop the classic watch from Snitch." \
  -F "images=@./classic-watch.png"
```

The API uses the existing Product model and ImageKit storage. It validates image MIME type,
extension, and file signature before uploading. Remote image URLs are not accepted in this MVP.

Success response:

```json
{
  "success": true,
  "message": "Product created successfully",
  "errors": [],
  "data": {
    "id": "PRODUCT_ID",
    "title": "Classic Watch",
    "status": "published"
  }
}
```

Repeating the same request with the same idempotency key returns the existing product. Reusing
that key with different content returns `409`.

## Errors

Responses have this shape:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "path": "price", "msg": "Price amount must be greater than zero" }
  ]
}
```

Common status codes:

- `400` invalid fields, images, or missing idempotency key
- `401` missing, revoked, or invalid API key
- `403` forbidden administrator operation
- `404` product or integration not found
- `409` duplicate SKU or conflicting/repeated request
- `429` rate limit exceeded
- `500` unexpected server failure (internal details are not returned)

## Local testing

From `backend/`, configure the existing MongoDB, ImageKit, and application variables in `.env`,
then run:

```bash
npm install
npm test
npm run dev
```

Use `http://localhost:3000` as the local base URL. Production deployments must use HTTPS,
restrict database/network access, and store the API key in a server-side secret manager.
