const LEGACY_CASE_URL =
  /^\/(?:case-studies(?:\/.*)?|case-study(?:\/.*)?|projects?(?:\/.*)?|portfolio(?:\/.*)?)$/i;

const MAX_BYTES = 18000;
const CAMPAIGN_KEYS = ["utm_source", "utm_medium", "utm_campaign"];
const SERVICE_NAMES = new Set([
  "Mechanical failure analysis",
  "FEA model review",
  "Structural analysis",
  "Fatigue analysis",
  "Vibration analysis",
  "Composite analysis",
  "Product development",
  "Design consultancy",
  "Manufacturing problem solving",
  "Critical parts development",
]);
const EMAIL_FORMAT = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
const UUID_FORMAT = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const BUSY_MESSAGE = "The enquiry could not be sent right now. Try again or email consult@konxis.com.";

function respond(status, body, headers = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

async function readEnquiry(request) {
  if (!request.body || Number(request.headers.get("Content-Length")) > MAX_BYTES) return null;

  const reader = request.body.pipeThrough(new TextDecoderStream()).getReader();
  let body = "";
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += new TextEncoder().encode(value).byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      body += value;
    }
    const data = JSON.parse(body);
    return data && typeof data === "object" && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

const textValue = (field, max) =>
  typeof field === "string" && field.trim().length <= max ? field.trim() : "";

async function receiveEnquiry(request, env, url) {
  if (request.method !== "POST") {
    return respond(405, { message: "Use POST to send an enquiry." }, { Allow: "POST" });
  }
  if (request.headers.get("Origin") !== url.origin) {
    return respond(403, { message: "Open the Konxis enquiry page and try again." });
  }
  if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") {
    return respond(415, { message: "Invalid enquiry format." });
  }

  const data = await readEnquiry(request);
  if (!data) return respond(400, { message: "The enquiry is invalid or too long." });

  const name = textValue(data.name, 100);
  const email = textValue(data.email, 254);
  const problem = textValue(data.problem, 3000);
  if (!name || !EMAIL_FORMAT.test(email) || !problem || data.reference) {
    return respond(400, { message: "Enter your name, a valid email address and a short description." });
  }

  const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (isLocal && env.KONXIS_PREVIEW === "true") return respond(200, { ok: true, preview: true });
  if (!env.RESEND_API_KEY || !env.ENQUIRY_FROM || !env.ENQUIRY_RATE_LIMITER) {
    return respond(503, { message: BUSY_MESSAGE });
  }

  const submissionKey = textValue(data.submissionKey, 36);
  const company = textValue(data.company, 160);
  const timeline = textValue(data.timeline, 100);
  const service = SERVICE_NAMES.has(data.service) ? data.service : "";
  const campaignLabels = CAMPAIGN_KEYS.flatMap((key) => {
    const value = textValue(data.campaign?.[key], 100);
    return value && /^[a-z0-9 _.-]+$/i.test(value) ? [`${key}: ${value}`] : [];
  });
  const message = [
    `Name: ${name}`,
    `Email: ${email}`,
    ...(company ? [`Company: ${company}`] : []),
    ...(timeline ? [`Timeline: ${timeline}`] : []),
    ...(service ? [`Service: ${service}`] : []),
    ...(campaignLabels.length ? ["", ...campaignLabels] : []),
    "",
    problem,
  ].join("\n");

  try {
    const key = request.headers.get("CF-Connecting-IP") || "unknown";
    const { success } = await env.ENQUIRY_RATE_LIMITER.limit({ key });
    if (!success) {
      return respond(429, { message: "Too many attempts. Wait a minute or email Konxis." }, { "Retry-After": "60" });
    }

    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `konxis-enquiry/${UUID_FORMAT.test(submissionKey) ? submissionKey : crypto.randomUUID()}`,
      },
      body: JSON.stringify({
        from: env.ENQUIRY_FROM,
        to: [env.ENQUIRY_TO || "consult@konxis.com"],
        reply_to: email,
        subject: "New Konxis engineering enquiry",
        text: message,
      }),
      signal: AbortSignal.timeout(8000),
    });

    if (result.ok && (await result.json())?.id) return respond(200, { ok: true });
  } catch {
    // Preserve the client's form values by returning a recoverable error.
  }
  return respond(502, { message: BUSY_MESSAGE });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/enquiry") return receiveEnquiry(request, env, url);

    if (LEGACY_CASE_URL.test(url.pathname)) {
      url.pathname = "/case-studies.html";
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === "/") {
      url.pathname = "/index.html";
      return env.ASSETS.fetch(new Request(url, request));
    }
    return env.ASSETS.fetch(request);
  },
};
