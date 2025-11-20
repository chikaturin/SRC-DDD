import "dotenv/config";
import axios from "axios";
import { setValue, getValue } from "../common/redis";
import { incrementKey } from "../common/redis";
import { AppDataSource } from "../../src/databases/data-source";
import { RefreshToken } from "../../src/databases/entities/refresh_token";
const ZNS_API_BASE_URL =
  process.env.ZNS_API_BASE_URL || "https://business.openapi.zalo.me";
const ZNS_ACCESS_TOKEN = process.env.ZNS_ACCESS_TOKEN || "";
const ZNS_TEMPLATE_ID_OTP = process.env.ZNS_TEMPLATE_ID_OTP || "";
const ZNS_REFRESH_TOKEN = process.env.ZNS_REFRESH_TOKEN || "";
const ZNS_APP_ID = process.env.ZNS_APP_ID || "";
const ZNS_SECRET_KEY = process.env.ZNS_SECRET_KEY || "";


if (!ZNS_ACCESS_TOKEN) {
  console.warn("Warning: ZNS_ACCESS_TOKEN is not set");
}
if (!ZNS_TEMPLATE_ID_OTP) {
  console.warn("Warning: ZNS_TEMPLATE_ID_OTP is not set");
}

export const OTP_TTL_SECONDS = Number(process.env.OTP_TTL_SECONDS || 45);
const OTP_SEND_LIMIT = Number(process.env.OTP_SEND_LIMIT || 3);
const OTP_SEND_LIMIT_WINDOW_SECONDS = Number(
  process.env.OTP_SEND_LIMIT_WINDOW_SECONDS || 3600
);

const TOKEN_CACHE_KEY = "zns:access_token";
const TOKEN_CACHE_KEY_REFRESH = "zns:refresh_token";
const TOKEN_CACHE_TTL = 3600;
const TOKEN_CACHE_TTL_ZNS = 86300;


async function getZnsAccessToken(): Promise<string> {
  let cachedToken: string | null;

  try {
    cachedToken = await getValue(TOKEN_CACHE_KEY);
  } catch (error) {
    console.error("Failed to get cached ZNS token from Redis:", error);
    cachedToken = null;
  }

  if (cachedToken) {
    return cachedToken;
  }

  if (!ZNS_ACCESS_TOKEN) {
    throw new Error("Missing ZNS_ACCESS_TOKEN env variable");
  }

  return ZNS_ACCESS_TOKEN;
}

function generateSixDigitOtp(): string {
  const code = Math.floor(100000 + Math.random() * 900000);
  return String(code);
}

function normalizePhone(phone: string): string {
  return phone.replace(/\s+/g, "");
}

const REFRESH_TOKEN_ROW_ID =
  process.env.ZNS_REFRESH_TOKEN_ROW_ID ||
  "eeeessss-ffff-gggg-hhhh-iiiiiiiiiiii";

async function getStoredRefreshToken(): Promise<string | null> {
  const repo = AppDataSource.getRepository(RefreshToken);
  const row = await repo.findOne({ where: { id: REFRESH_TOKEN_ROW_ID } });
  return row?.refresh_token ?? null;
}

async function setStoredRefreshToken(newToken: string): Promise<void> {
  const repo = AppDataSource.getRepository(RefreshToken);
  const existing = await repo.findOne({ where: { id: REFRESH_TOKEN_ROW_ID } });
  if (existing) {
    existing.refresh_token = newToken;
    await repo.save(existing);
  } else {
    const row = repo.create({
      id: REFRESH_TOKEN_ROW_ID,
      refresh_token: newToken,
    });
    await repo.save(row);
  }
}

export async function refreshZnsToken(): Promise<string> {
  if (!ZNS_APP_ID) {
    throw new Error("Missing ZNS_APP_ID env variable");
  }
  if (!ZNS_SECRET_KEY) {
    throw new Error("Missing ZNS_SECRET_KEY env variable");
  }

  let refreshToken: string | null = await getStoredRefreshToken();
  if (!refreshToken && ZNS_REFRESH_TOKEN) {
    refreshToken = ZNS_REFRESH_TOKEN;
    try {
      await setStoredRefreshToken(refreshToken);
    } catch (e) {
      console.warn("Failed to seed DB refresh token from env", e);
    }
  }
  if (!refreshToken) {
    throw new Error("Missing refresh token in DB and env");
  }

  const payload = {
    refresh_token: refreshToken,
    grant_type: "refresh_token",
    app_id: ZNS_APP_ID,
  };

  console.log("Using app_id:", ZNS_APP_ID);
  console.log("Using secret_key:", ZNS_SECRET_KEY ? "***" : "NOT SET");

  try {
    const response = await axios.post(
      `https://oauth.zaloapp.com/v4/oa/access_token`,
      payload,
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          secret_key: ZNS_SECRET_KEY,
        },
        timeout: 10000,
      }
    );

    console.log("ZNS API Response:", JSON.stringify(response.data, null, 2));

    if (response.data.error || response.data.error_name) {
      const errorMsg =
        response.data.error_description ||
        response.data.error_name ||
        "Unknown ZNS API error";
      throw new Error(
        `ZNS API Error: ${errorMsg} (Code: ${response.data.error})`
      );
    }

    const {
      access_token,
      expires_in,
      refresh_token: newRefreshToken,
    } = response.data;

    if (!access_token || typeof access_token !== "string") {
      throw new Error("Invalid access_token received from ZNS API");
    }

    if (typeof newRefreshToken === "string" && newRefreshToken.length > 0) {
      try {
        await setStoredRefreshToken(newRefreshToken);
      } catch (e) {
        console.error("Failed to update refresh token in DB", e);
      }
    }

    const ttlSeconds =
      typeof expires_in === "number" && expires_in > 0
        ? expires_in
        : TOKEN_CACHE_TTL_ZNS;

    console.log(`Token expires in: ${expires_in}, using TTL: ${ttlSeconds}`);

    await setValue(TOKEN_CACHE_KEY, access_token, {
      ttlSeconds: ttlSeconds,
    });

    console.log("ZNS access token refreshed successfully");
    return access_token;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to refresh ZNS access token: ${error.message}`);
    } else {
      throw new Error("Failed to refresh ZNS access token");
    }
  }
}


export async function sendZnsOtp(
  phoneNumber: string
): Promise<{ ttl: number }> {
  console.log("Send ZNS to " + phoneNumber);

  if (!ZNS_TEMPLATE_ID_OTP) {
    throw new Error("Missing ZNS_TEMPLATE_ID_OTP env variable");
  }

  if (!phoneNumber || typeof phoneNumber !== "string") {
    throw new Error("Invalid phone number provided");
  }

  const normalizedPhone = normalizePhone(phoneNumber);

  if (!normalizedPhone || normalizedPhone.length < 10) {
    throw new Error("Phone number is too short after normalization");
  }

  let otp;

  if (process.env.OTP_DISABLE_SEND === "true") {
    otp = "111111";
  } else {
    otp = generateSixDigitOtp();
  }

  const attemptsKey = `otp:counter:${normalizedPhone}`;

  let attempts: number;
  try {
    attempts = await incrementKey(attemptsKey, OTP_SEND_LIMIT_WINDOW_SECONDS);
  } catch (error) {
    console.error(
      `Failed to check/increment OTP attempts for ${normalizedPhone}:`,
      error
    );
    throw new Error("Failed to process OTP request due to Redis error");
  }

  if (attempts > OTP_SEND_LIMIT) {
    throw new Error("OTP request limit exceeded");
  }

  const otpKey = `otp:${normalizedPhone}`;

  try {
    await setValue(otpKey, otp, {
      ttlSeconds: OTP_TTL_SECONDS,
    });
  } catch (error) {
    console.error(
      `Failed to store OTP in Redis for ${normalizedPhone}:`,
      error
    );
    throw new Error("Failed to store OTP due to Redis error");
  }

  if (process.env.OTP_DISABLE_SEND === "true") {
    console.log(`[TEST MODE] OTP generated for ${normalizedPhone}: ${otp}`);
    console.log(`[TEST MODE] OTP will expire in ${OTP_TTL_SECONDS} seconds`);
    return { ttl: OTP_TTL_SECONDS };
  }

  const payload = {
    phone: normalizedPhone,
    template_id: ZNS_TEMPLATE_ID_OTP,
    template_data: {
      otp: otp,
    },
    tracking_id: String(attempts),
  };

  const accessToken = await getZnsAccessToken();

  const responseZNS = await axios.post(
    `${ZNS_API_BASE_URL}/message/template`,
    payload,
    {
      headers: {
        "Content-Type": "application/json",
        access_token: accessToken,
      },
      timeout: 10000,
    }
  );

  if (responseZNS.data.message === "Zalo account not existed") {
    return { ttl: 0 };
  }
  console.log("Send ZNS otp success");

  return { ttl: OTP_TTL_SECONDS };
}

