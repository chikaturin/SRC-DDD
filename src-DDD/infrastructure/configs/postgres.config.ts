import "reflect-metadata";
import { DataSource, Logger, QueryRunner } from "typeorm";
import * as dotenv from "dotenv";
import { getRequestContext } from "../common/middlewares/request_context";

dotenv.config();

class ContextLogger implements Logger {
  logQuery(query: string, parameters?: unknown[]) {
    const ctx = getRequestContext();
    console.log("SQL QUERY", {
      requestId: ctx?.requestId,
      userId: ctx?.userId,
      query,
      parameters,
    });
  }
  logQueryError(error: string | Error, query: string, parameters?: unknown[]) {
    const ctx = getRequestContext();
    console.error("SQL ERROR", {
      requestId: ctx?.requestId,
      userId: ctx?.userId,
      query,
      parameters,
      error,
    });
  }
  logQuerySlow(time: number, query: string, parameters?: unknown[]) {
    const ctx = getRequestContext();
    console.warn("SQL SLOW", {
      requestId: ctx?.requestId,
      userId: ctx?.userId,
      time,
      query,
      parameters,
    });
  }
  logSchemaBuild(message: string) {
    console.log("SCHEMA", message);
  }
  logMigration(message: string) {
    console.log("MIGRATION", message);
  }
  log(level: "log" | "info" | "warn", message: unknown) {
    console[level]("TYPEORM", message);
  }
}

const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 1543),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  entities: ["dist/**/*.entity.js"],
  synchronize: process.env.NODE_ENV !== "production",
  logging: true,
  logger: new ContextLogger(),
});

export { AppDataSource };
