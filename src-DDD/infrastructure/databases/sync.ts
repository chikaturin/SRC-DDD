import "dotenv/config";
import { AppDataSource } from "./data-source";

async function main(): Promise<void> {
  try {
    await AppDataSource.setOptions({ synchronize: true }).initialize();
    console.log("Database schema synchronized successfully");
    await AppDataSource.destroy();
  } catch (error) {
    console.error("Failed to synchronize database schema", error);
    process.exit(1);
  }
}

void main();
