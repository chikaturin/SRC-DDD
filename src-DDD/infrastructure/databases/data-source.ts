import "reflect-metadata";
import { DataSource } from "typeorm";
import { Admin } from "./entities/Admin";
import { Role } from "./entities/Role";
import { Permission } from "./entities/Permission";
export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 1543),
  username: process.env.DB_USERNAME || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_NAME || "nexdrop",
  entities: [
    Admin,
    Role,
    Permission,
  ],
  synchronize: false,
  logging: process.env.NODE_ENV === "development",
});
