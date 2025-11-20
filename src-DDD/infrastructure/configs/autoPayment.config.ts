import "dotenv/config";
import crypto from "crypto";


//convert APP_ID to int
const APP_ID= process.env.AUTO_APP_ID || "";
const APP_ID_INT = parseInt(APP_ID);
const MAC_KEY=process.env.AUTO_MAC_KEY || "";
const CALL_BACK_KEY=process.env.AUTO_MACKEY || "";

if (!APP_ID || !MAC_KEY || !CALL_BACK_KEY) {
  throw new Error("Missing APP_ID, MAC_KEY, or CALL_BACK_KEY env variable");
}

// Export các hàm và interface
export { generateZalopayMac, ZalopayMacData,APP_ID_INT,MAC_KEY,CALL_BACK_KEY };




// Interface cho dữ liệu tạo MAC theo chuẩn Zalopay
interface ZalopayMacData {
  app_trans_id: string;
  app_user: string;
  amount: number;
  app_time: number;
  embed_data?: string;
  item?: string;
}

// Hàm tạo MAC theo chuẩn Zalopay
async function generateZalopayMac(data: ZalopayMacData): Promise<string> {
  // Tạo chuỗi hmacinput theo format: app_id/app_trans_id/app_user/amount/app_time/embed_data/item
  const hmacinput = [
    APP_ID_INT,
    data.app_trans_id,
    data.app_user,
    data.amount.toString(),
    data.app_time.toString(),
    data.embed_data || "",
    data.item || ""
  ].join("|");

  console.log("hmacinput", hmacinput);
  
  // Tạo MAC sử dụng HMAC-SHA256
  const mac = crypto
    .createHmac("sha256", MAC_KEY)
    .update(hmacinput)
    .digest("hex");
    
  return mac;
}



