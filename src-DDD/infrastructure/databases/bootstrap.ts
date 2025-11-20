import "dotenv/config";
import { Client } from "pg";
import { AppDataSource } from "./data-source";

function quoteIdent(identifier: string): string {
  return '"' + identifier.replace(/"/g, '""') + '"';
}

function quoteLiteral(value: string): string {
  return "'" + value.replace(/'/g, "''") + "'";
}

async function ensureRole(
  client: Client,
  username: string,
  password: string
): Promise<void> {
  const roleIdent = quoteIdent(username);
  const exists = await client.query(
    "SELECT 1 FROM pg_roles WHERE rolname = $1",
    [username]
  );
  if (exists.rowCount === 0) {
    const passLiteral = quoteLiteral(password);
    await client.query(
      `CREATE ROLE ${roleIdent} LOGIN PASSWORD ${passLiteral}`
    );
  } else {
    const passLiteral = quoteLiteral(password);
    await client.query(
      `ALTER ROLE ${roleIdent} WITH LOGIN PASSWORD ${passLiteral}`
    );
  }
}

async function ensureDatabase(
  client: Client,
  dbName: string,
  owner: string
): Promise<void> {
  const { rows } = await client.query<{ exists: boolean }>(
    `SELECT EXISTS(SELECT 1 FROM pg_database WHERE datname = $1) AS exists`,
    [dbName]
  );
  if (!rows[0]?.exists) {
    const dbIdent = quoteIdent(dbName);
    const ownerIdent = quoteIdent(owner);
    await client.query(`CREATE DATABASE ${dbIdent} OWNER ${ownerIdent}`);
  } else {
    const dbIdent = quoteIdent(dbName);
    const ownerIdent = quoteIdent(owner);
    await client.query(`ALTER DATABASE ${dbIdent} OWNER TO ${ownerIdent}`);
  }
}

async function migratePackageSnapshot(client: Client): Promise<void> {
  try {
    // Check if table exists
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'subscription_records'
      )
    `);

    if (!tableCheck.rows[0]?.exists) {
      console.log(
        "subscription_records table does not exist yet, skipping migration"
      );
      return;
    }

    // Check if column exists
    const columnCheck = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public'
      AND table_name = 'subscription_records' 
      AND column_name = 'packageSnapshot'
    `);

    if (columnCheck.rowCount === 0) {
      console.log("Adding packageSnapshot column to subscription_records...");

      // Add column as nullable first
      await client.query(`
        ALTER TABLE subscription_records 
        ADD COLUMN "packageSnapshot" jsonb
      `);

      // Update existing records with packageSnapshot from servicePackage
      await client.query(`
        UPDATE subscription_records sr
        SET "packageSnapshot" = jsonb_build_object(
          'name', sp.name,
          'durationDays', sp."durationDays",
          'price', sp.price,
          'quota', jsonb_build_object(
            'small', sp."parcelQuotaSmall",
            'medium', sp."parcelQuotaMedium",
            'large', COALESCE(sp."parcelQuotaLarge", 0),
            'overSize', COALESCE(sp."parcelQuotaOverSize", 0)
          )
        )
        FROM service_packages sp
        WHERE sr."servicePackageId" = sp.id
        AND sr."packageSnapshot" IS NULL
      `);

      console.log("packageSnapshot column added and migrated successfully");
    } else {
      console.log("packageSnapshot column already exists");
    }
  } catch (error) {
    console.error("Error migrating packageSnapshot:", error);
    // Don't throw, let schema sync handle it
  }
}

async function main(): Promise<void> {
  const host = process.env.DB_HOST || "localhost";
  const port = Number(process.env.DB_PORT || 5432);
  const appUser = process.env.DB_USERNAME || "postgres";
  const appPass = process.env.DB_PASSWORD || "postgres";
  const dbName = process.env.DB_NAME || "nexdrop";

  const superUser = process.env.PG_SUPERUSER || "postgres";
  const superPass = process.env.PG_SUPERPASS || "postgres";

  const admin = new Client({
    host,
    port,
    user: superUser,
    password: superPass,
    database: "postgres",
  });

  try {
    await admin.connect();
    await ensureRole(admin, appUser, appPass);
    await ensureDatabase(admin, dbName, appUser);
    await admin.end();

    // Run migration before schema sync
    const migrationClient = new Client({
      host,
      port,
      user: superUser,
      password: superPass,
      database: dbName,
    });

    try {
      await migrationClient.connect();
      await migratePackageSnapshot(migrationClient);
      await migrationClient.end();
    } catch (error) {
      console.warn("Migration warning (may be expected if DB is new):", error);
      try {
        await migrationClient.end();
      } catch {}
    }

    await AppDataSource.setOptions({ synchronize: true }).initialize();
    console.log("Database and user ensured, schema synchronized successfully");
    await AppDataSource.destroy();
  } catch (error) {
    console.error("Failed to bootstrap database", error);
    try {
      await admin.end();
    } catch {}
    process.exit(1);
  }
}

void main();
