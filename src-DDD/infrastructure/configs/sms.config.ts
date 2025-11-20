import "dotenv/config";
import axios from "axios";
import { setValue, getValue } from "../common/redis";
import { incrementKey } from "../common/redis";

const SMS_API_BASE_URL =
  process.env.SMS_API_BASE_URL ||
  "https://api01.sms.fpt.net/api/push-brandname-otp";
const SMS_SESSION_ID = process.env.SMS_SESSION_ID;
const SMS_BRAND_NAME = process.env.SMS_BRAND_NAME;
const SMS_ACCESS_TOKEN_URL =
  process.env.SMS_ACCESS_TOKEN_URL || "https://api01.sms.fpt.net/oauth2/token";
const SMS_CLIENT_ID = process.env.SMS_CLIENT_ID || "";
const SMS_CLIENT_SECRET = process.env.SMS_CLIENT_SECRET || "";
const OTP_TTL_SECONDS = Number(process.env.OTP_TTL_SECONDS || 60);

const OTP_SEND_LIMIT = Number(process.env.OTP_SEND_LIMIT || 3);
const OTP_SEND_LIMIT_WINDOW_SECONDS = Number(
  process.env.OTP_SEND_LIMIT_WINDOW_SECONDS || 3600
);

function generateSixDigitOtp(): string {
  const code = Math.floor(100000 + Math.random() * 900000);
  return String(code);
}

function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, "");
}

function toBase64(data: string): string {
  return Buffer.from(data, "utf-8").toString("base64");
}

export async function getAccessToken(): Promise<string> {
  if (!SMS_SESSION_ID) {
    throw new Error("Missing SMS_SESSION_ID env variable");
  }
  if (!SMS_ACCESS_TOKEN_URL) {
    throw new Error("Missing SMS_ACCESS_TOKEN_URL env variable");
  }
  if (!SMS_CLIENT_ID) {
    throw new Error("Missing SMS_CLIENT_ID env variable");
  }
  if (!SMS_CLIENT_SECRET) {
    throw new Error("Missing SMS_CLIENT_SECRET env variable");
  }
  const accessToken = await axios.post(SMS_ACCESS_TOKEN_URL, {
    client_id: SMS_CLIENT_ID,
    client_secret: SMS_CLIENT_SECRET,
    scope: "send_brandname_otp send_brandname",
    session_id: SMS_SESSION_ID,
    grant_type: "client_credentials",
  });
  if (accessToken.status !== 200) {
    throw new Error("Failed to get access token");
  }
  console.log("Access Token:", accessToken.data.access_token);
  return accessToken.data.access_token;
}

export async function sendSmsOtp(
  phoneNumber: string
): Promise<{ ttl: number }> {
  if (!phoneNumber) {
    throw new Error("Missing phoneNumber env variable");
  }

  console.log("🔗 [SMS] Sending OTP to", phoneNumber);

  const normalizedPhone = normalizePhone(phoneNumber);
  let otp = await getValue(`otp:${normalizedPhone}`);

  if (!otp) {
    otp = generateSixDigitOtp();
  }

  const attemptsKey = `otp:counter:${normalizedPhone}`;
  const attempts = await incrementKey(
    attemptsKey,
    OTP_SEND_LIMIT_WINDOW_SECONDS
  );

  if (attempts > OTP_SEND_LIMIT) {
    throw new Error("OTP request limit exceeded");
  }

  await setValue(`otp:${normalizedPhone}`, otp, {
    ttlSeconds: OTP_TTL_SECONDS,
  });

  // Check test mode first before calling SMS API
  if (process.env.OTP_DISABLE_SEND === "true") {
    console.log(`[TEST MODE] OTP generated for ${normalizedPhone}: ${otp}`);
    console.log(`[TEST MODE] OTP will expire in ${OTP_TTL_SECONDS} seconds`);
    return { ttl: OTP_TTL_SECONDS };
  }

  if (!SMS_SESSION_ID) {
    throw new Error("Missing SMS_SESSION_ID env variable");
  }
  if (!SMS_BRAND_NAME) {
    throw new Error("Missing SMS_BRAND_NAME env variable");
  }

  let accessToken: string;

  const cachedAccessToken = await getValue(`otp_sms_accessToken`);
  if (cachedAccessToken) {
    accessToken = cachedAccessToken;
    console.log("Use cached access token");
  } else {
    accessToken = await getAccessToken();
    await setValue(`otp_sms_accessToken`, accessToken, {
      ttlSeconds: 86300,
    });
    console.log("Get new access token");
  }

  const content_message = "OTP SMS digital: " + otp;
  const embed_message = toBase64(content_message);
  const payload = {
    access_token: accessToken,
    session_id: SMS_SESSION_ID,
    BrandName: SMS_BRAND_NAME,
    Phone: normalizedPhone,
    Message: embed_message,
    RequestId: "None",
  };

  console.log("Payload:", payload);

  const response = await axios.post(SMS_API_BASE_URL, payload, {
    timeout: 10000,
  });

  console.log("Send SMS otp success");

  return { ttl: OTP_TTL_SECONDS };
}
