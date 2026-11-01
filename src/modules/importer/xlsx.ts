import * as XLSX from "xlsx";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Importer idempoten untuk aruna_data_layanan_draf.xlsx.
 * Aturan: semua draf, skip unavailable, `-` → null, preserve sub-kategori.
 * ponytail: validasi Metadata_Sumber lengkap, test coverage, progress tracking.
 */

export interface ImportResult {
  success: boolean;
  imported: {
    serviceTypes: number;
    requirements: number;
    notes: number;
    flowSteps: number;
    channels: number;
  };
  skipped: number;
  errors: string[];
}

interface LayananRow {
  ID: number;
  "Kode Layanan": string;
  "Nama Layanan": string;
  Kategori: string;
  "Status Portal": string;
  "Kode Alur": string | null;
}

interface SyaratRow {
  ID: number;
  "Layanan ID": string;
  "Nama Layanan": string;
  "Sub-Kategori Pemohon": string;
  No: string;
  "Jenis Data Dukung": string;
  "Keterangan / Kondisi": string;
  "Asal Data": string;
}

interface CatatanRow {
  ID: number;
  "Layanan ID": string;
  "Nama Layanan": string;
  "Jenis Catatan": string;
  No: string;
  "Isi Catatan": string;
  Keterangan: string;
}

interface AlurRow {
  "Kode Alur": string;
  Langkah: number;
  "Judul Langkah": string;
  Keterangan: string;
  "Asal Data": string;
}

interface KanalRow {
  Kanal: string;
  Jenis: string;
  "Alamat / Nomor": string;
  "Asal Data": string;
}

/** Transform `-` string atau null menjadi null */
function normalizeValue(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const str = String(val).trim();
  return str === "-" || str === "" ? null : str;
}

/**
 * Import data dari file xlsx ke database (status draft).
 */
export async function importDataLayanan(
  supabase: SupabaseClient,
  filePath: string
): Promise<ImportResult> {
  const result: ImportResult = {
    success: false,
    imported: { serviceTypes: 0, requirements: 0, notes: 0, flowSteps: 0, channels: 0 },
    skipped: 0,
    errors: [],
  };

  try {
    const workbook = XLSX.readFile(filePath);

    // Validate required sheets
    const requiredSheets = ["Layanan", "Syarat", "Catatan", "Alur", "Kanal_Resmi"];
    for (const sheet of requiredSheets) {
      if (!workbook.Sheets[sheet]) {
        result.errors.push(`Sheet ${sheet} tidak ditemukan`);
        return result;
      }
    }

    // 1. Parse Layanan (skip unavailable)
    const layananRows = XLSX.utils.sheet_to_json<LayananRow>(workbook.Sheets["Layanan"]!, {
      defval: null,
    });
    const availableLayanan = layananRows.filter(
      (r) => r["Status Portal"] && r["Status Portal"] !== "Belum tersedia"
    );

    // Collect unique flow_codes for Alur import (deduplicate)
    const uniqueFlowCodes = [...new Set(availableLayanan.map(r => r["Kode Alur"]).filter(Boolean))];

    for (const row of availableLayanan) {
      const { data: existing } = await supabase
        .from("service_types")
        .select("id")
        .eq("code", row["Kode Layanan"])
        .single();

      if (existing) {
        result.skipped++;
        continue;
      }

      const { data: inserted, error } = await supabase
        .from("service_types")
        .insert({
          code: row["Kode Layanan"],
          name: row["Nama Layanan"],
          category: row.Kategori,
          portal_status: "draft",
        })
        .select("id, code")
        .single();

      if (error) {
        result.errors.push(`Layanan ${row["Kode Layanan"]}: ${error.message}`);
        continue;
      }

      result.imported.serviceTypes++;

      // 2. Parse Syarat untuk layanan ini
      const syaratRows = XLSX.utils.sheet_to_json<SyaratRow>(workbook.Sheets["Syarat"]!, {
        defval: null,
      });
      const syaratFiltered = syaratRows.filter((r) => r["Layanan ID"] === row["Kode Layanan"]);

      for (const syarat of syaratFiltered) {
        const { error: syaratErr } = await supabase.from("service_requirements").insert({
          service_type_id: inserted!.id,
          sub_category: normalizeValue(syarat["Sub-Kategori Pemohon"]) || "default",
          item_label: normalizeValue(syarat.No),
          requirement_text: normalizeValue(syarat["Jenis Data Dukung"]) || "",
          condition_text: normalizeValue(syarat["Keterangan / Kondisi"]),
          origin: syarat["Asal Data"] === "Dataset" ? "dataset" : "keterangan_petugas",
          verification_status: "draft",
        });

        if (syaratErr) {
          result.errors.push(
            `Syarat ${row["Kode Layanan"]} ID ${syarat.ID}: ${syaratErr.message}`
          );
        } else {
          result.imported.requirements++;
        }
      }

      // 3. Parse Catatan
      const catatanRows = XLSX.utils.sheet_to_json<CatatanRow>(workbook.Sheets["Catatan"]!, {
        defval: null,
      });
      const catatanFiltered = catatanRows.filter((r) => r["Layanan ID"] === row["Kode Layanan"]);

      for (const catatan of catatanFiltered) {
        const { error: catatanErr } = await supabase.from("service_notes").insert({
          service_type_id: inserted!.id,
          note_type: normalizeValue(catatan["Jenis Catatan"]) || "general",
          item_label: normalizeValue(catatan.No),
          note_text: normalizeValue(catatan["Isi Catatan"]) || "",
          condition_text: normalizeValue(catatan.Keterangan),
          origin: catatan.Keterangan === "Dataset" ? "dataset" : "keterangan_petugas",
          verification_status: "draft",
        });

        if (catatanErr) {
          result.errors.push(
            `Catatan ${row["Kode Layanan"]} ID ${catatan.ID}: ${catatanErr.message}`
          );
        } else {
          result.imported.notes++;
        }
      }

      // 4. Parse Kanal Resmi (per service)
      const kanalRows = XLSX.utils.sheet_to_json<KanalRow>(workbook.Sheets["Kanal_Resmi"]!, {
        defval: null,
      });
      const kanalFiltered = kanalRows.filter((r) => r.Kanal === row["Kode Layanan"]);

      for (const kanal of kanalFiltered) {
        const { error: kanalErr } = await supabase.from("official_channels").insert({
          channel_name: row["Kode Layanan"] + " " + normalizeValue(kanal.Jenis),
          channel_type: normalizeValue(kanal.Jenis)?.toLowerCase() === "web" ? "web" : 
                       normalizeValue(kanal.Jenis)?.toLowerCase() === "play store" ? "play_store" :
                       normalizeValue(kanal.Jenis)?.toLowerCase() === "telepon" ? "telepon" :
                       normalizeValue(kanal.Jenis)?.toLowerCase() === "whatsapp" ? "whatsapp" : "browser",
          channel_value: normalizeValue(kanal["Alamat / Nomor"]) || "",
          origin: kanal["Asal Data"] === "Halaman Resmi" || kanal["Asal Data"]?.includes?.("Halaman resmi") ? "halaman_resmi" : "keterangan_petugas",
          verification_status: "draft",
        });

        if (kanalErr) {
          result.errors.push(`Kanal ${row["Kode Layanan"]} ${kanal.Jenis}: ${kanalErr.message}`);
        } else {
          result.imported.channels++;
        }
      }
    }

    // 5. Parse Alur (per flow_code, not per service - unique constraint on flow_code+step_number)
    const alurRows = XLSX.utils.sheet_to_json<AlurRow>(workbook.Sheets["Alur"]!, {
      defval: null,
    });

    for (const flowCode of uniqueFlowCodes) {
      const alurFiltered = alurRows.filter((r) => r["Kode Alur"] === flowCode);

      for (const alur of alurFiltered) {
        const { error: alurErr } = await supabase.from("service_flow_steps").insert({
          flow_code: flowCode,
          step_number: alur.Langkah,
          step_title: normalizeValue(alur["Judul Langkah"]) || "",
          step_description: normalizeValue(alur.Keterangan) || "",
          origin: alur["Asal Data"] === "Dataset" ? "dataset" : "keterangan_petugas",
          verification_status: "draft",
        });

        if (alurErr) {
          result.errors.push(`Alur ${flowCode} Langkah ${alur.Langkah}: ${alurErr.message}`);
        } else {
          result.imported.flowSteps++;
        }
      }
    }

    // 6. Parse Kanal Resmi (global channels, not per-service)
    const globalKanalRows = XLSX.utils.sheet_to_json<KanalRow>(workbook.Sheets["Kanal_Resmi"]!, {
      defval: null,
    });

    for (const kanal of globalKanalRows) {
      const { error: kanalErr } = await supabase.from("official_channels").insert({
        channel_name: normalizeValue(kanal.Kanal) || "",
        channel_type: normalizeValue(kanal.Jenis)?.toLowerCase() === "web" ? "web" : 
                     normalizeValue(kanal.Jenis)?.toLowerCase() === "play store" ? "play_store" :
                     normalizeValue(kanal.Jenis)?.toLowerCase() === "telepon" ? "telepon" :
                     normalizeValue(kanal.Jenis)?.toLowerCase() === "whatsapp" ? "whatsapp" : "browser",
        channel_value: normalizeValue(kanal["Alamat / Nomor"]) || "",
        origin: kanal["Asal Data"] === "Halaman Resmi" || kanal["Asal Data"]?.includes?.("Halaman resmi") ? "halaman_resmi" : "keterangan_petugas",
        verification_status: "draft",
      });

      if (kanalErr) {
        result.errors.push(`Kanal ${kanal.Kanal}: ${kanalErr.message}`);
      } else {
        result.imported.channels++;
      }
    }

    result.success = result.errors.length === 0;
    return result;
  } catch (error) {
    result.errors.push(error instanceof Error ? error.message : String(error));
    return result;
  }
}

/**
 * Validasi struktur file xlsx sebelum import.
 */
export function validateXlsxStructure(filePath: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  try {
    const workbook = XLSX.readFile(filePath);
    const requiredSheets = ["Layanan", "Syarat", "Catatan", "Alur", "Kanal_Resmi", "Metadata_Sumber"];

    for (const sheet of requiredSheets) {
      if (!workbook.Sheets[sheet]) {
        errors.push(`Sheet ${sheet} tidak ditemukan`);
      }
    }

    return { valid: errors.length === 0, errors };
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error));
    return { valid: false, errors };
  }
}
