import { createClient } from "@supabase/supabase-js";
import { importDataLayanan, validateXlsxStructure } from "../src/modules/importer/xlsx";
import path from "path";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

async function main() {
  console.log("Validating XLSX structure...");
  const filePath = path.join(process.cwd(), "data/import/aruna_data_layanan_draf.xlsx");
  const validation = validateXlsxStructure(filePath);
  
  if (!validation.valid) {
    console.error("Validation failed:", validation.errors);
    process.exit(1);
  }
  console.log("✓ Structure valid");

  console.log("Connecting to Supabase...");
  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  console.log("Starting import...");
  const result = await importDataLayanan(supabase, filePath);

  console.log("\n=== Import Result ===");
  console.log("Success:", result.success);
  console.log("Imported:");
  console.log("  Service Types:", result.imported.serviceTypes);
  console.log("  Requirements:", result.imported.requirements);
  console.log("  Notes:", result.imported.notes);
  console.log("  Flow Steps:", result.imported.flowSteps);
  console.log("  Channels:", result.imported.channels);
  console.log("Skipped:", result.skipped);
  console.log("Errors:", result.errors.length);
  
  if (result.errors.length > 0) {
    console.log("\nError details:");
    for (const err of result.errors) {
      console.log("  -", err);
    }
  }

  if (!result.success) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});