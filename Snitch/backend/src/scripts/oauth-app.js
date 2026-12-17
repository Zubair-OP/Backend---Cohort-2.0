// Registers an app that sellers can connect with the "Connect" button (OAuth).
// Usage:
//   npm run integration:app -- register --name="Vocal Studios" --website=https://vocal.example \
//        --redirect-uri=https://vocal.example/api/stores/oauth/snitch/callback [--redirect-uri=...]
// Running it again for the same name rotates the client secret and replaces the redirect URIs.
import connectDB from "../config/db.js";
import { registerApp } from "../controllers/oauth.controller.js";

const [, , command, ...args] = process.argv;
const value = (flag) => args.filter((a) => a.startsWith(`--${flag}=`)).map((a) => a.slice(flag.length + 3).trim());
const [name] = value("name");
const [website] = value("website");
const redirectUris = value("redirect-uri");

const validUri = (u) => {
  try {
    const url = new URL(u);
    return url.protocol === "https:" || ["localhost", "127.0.0.1"].includes(url.hostname);
  } catch {
    return false;
  }
};

if (command !== "register" || !name || !redirectUris.length) {
  console.error('Usage: npm run integration:app -- register --name="App name" --redirect-uri=https://... [--website=https://...]');
  process.exitCode = 1;
} else if (!redirectUris.every(validUri)) {
  console.error("Redirect URIs must be https (http is allowed only for localhost).");
  process.exitCode = 1;
} else {
  try {
    await connectDB();
    const { clientId, clientSecret } = await registerApp({ name, website, redirectUris });
    console.log(`App "${name}" registered. Put these in the app's server environment:`);
    console.log(`SNITCH_CLIENT_ID=${clientId}`);
    console.log(`SNITCH_CLIENT_SECRET=${clientSecret}`);
    console.log("The secret is shown only once.");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    const mongoose = await import("mongoose");
    await mongoose.default.disconnect();
  }
}
