import cron from "node-cron";
import { refreshZnsToken } from "./zns.config";
import { reduceTime } from "../controllers/subscription-record/subscription-record.controller";
import {
  ReduceOutBoundTime,
  ReduceStorageTime,
} from "../controllers/parcel/parcel.controller";

export function startZnsTokenRefreshCron24h() {
  cron.schedule(
    "0 0 * * *",
    async () => {
      console.log("🕐 [CRON] Starting ZNS token refresh (daily at 00:00)...");
      try {
        await refreshZnsToken();
        console.log("✅ [CRON] ZNS token refreshed successfully");
      } catch (error) {
        console.error("❌ [CRON] Failed to refresh ZNS token:", error);
      }
    },
    {
      timezone: "Asia/Ho_Chi_Minh",
    }
  );

  console.log("🚀 ZNS token refresh cron job started (daily at 00:00)");
}

export function startReduceTime() {
  cron.schedule(
    "0 0 * * *", // Chạy mỗi 1 giây
    async () => {
      console.log("🕐 [CRON] Starting Reduce Time...");
      try {
        await reduceTime();
        await ReduceStorageTime();
        await ReduceOutBoundTime();
        console.log(
          "✅ [CRON] Reduce Time successfully Reduce Storage Time and Reduce Out Bound Time"
        );
      } catch (error) {
        console.error("❌ [CRON] Failed to Reduce Time:", error);
      }
    },
    {
      timezone: "Asia/Ho_Chi_Minh",
    }
  );

  console.log("🚀 Reduce Time cron job started (daily at 00:00)");
}

