const admin = require("firebase-admin");
const path = require("path");
const fs = require("fs");

const defaultConfigPath = path.resolve(__dirname, "firebase_config.json");
const resolvedEnvPath = process.env.FIREBASE_CONFIG_PATH
  ? path.resolve(process.cwd(), process.env.FIREBASE_CONFIG_PATH)
  : null;

const candidatePaths = [resolvedEnvPath, defaultConfigPath].filter(
  Boolean
) as string[];
const existingPath = candidatePaths.find((p) => fs.existsSync(p));

if (!existingPath) {
  throw new Error(
    `Firebase config file not found. Tried: ${candidatePaths.join(", ")}`
  );
}

const serviceAccount = require(existingPath);

if (!serviceAccount) {
  console.error("Service account not found");
} else {
  console.log("Service account found");
}

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

export async function sendNotification(
  token: string,
  title: string,
  body: string,
  data?: any
) {
  try {
    const message = {
      notification: {
        title: title,
        body: body,
      },
      data: data || {},
      token: token,
    };

    const response = await admin.messaging().send(message);
    console.log("Successfully sent message:", response);
    return {
      success: true,
      messageId: response,
      error: null,
    };
  } catch (error) {
    console.error("Error sending message:", error);
    return {
      success: false,
      messageId: null,
      error: error,
    };
  }
}

// Function để gửi notification cho nhiều devices
export async function sendNotificationToMultipleDevices(
  tokens: string[],
  title: string,
  body: string,
  data?: any
) {
  try {
    const message = {
      notification: {
        title: title,
        body: body,
      },
      data: data || {},
      tokens: tokens,
    };

    const response = await admin.messaging().sendEachForMulticast(message);
    console.log("Successfully sent message to multiple devices:", response);

    return {
      success: true,
      successCount: response.successCount,
      failureCount: response.failureCount,
      responses: response.responses,
      error: null,
    };
  } catch (error) {
    console.error("Error sending message to multiple devices:", error);
    return {
      success: false,
      successCount: 0,
      failureCount: tokens.length,
      responses: null,
      error: error,
    };
  }
}

// Function để gửi notification theo topic
export async function sendNotificationToTopic(
  topic: string,
  title: string,
  body: string,
  data?: any
) {
  try {
    const message = {
      notification: {
        title: title,
        body: body,
      },
      data: data || {},
      topic: topic,
    };

    const response = await admin.messaging().send(message);
    console.log("Successfully sent message to topic:", response);
    return {
      success: true,
      messageId: response,
      error: null,
    };
  } catch (error) {
    console.error("Error sending message to topic:", error);
    return {
      success: false,
      messageId: null,
      error: error,
    };
  }
}
