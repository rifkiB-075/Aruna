import { execSync } from 'child_process';
import fs from 'fs';

const output = execSync('npx supabase status --output json 2>/dev/null', { 
  encoding: 'utf8', 
  cwd: 'C:\\Users\\Acer\\Downloads\\aruna_extracted_v2\\aruna' 
});
const parsed = JSON.parse(output);
const key = parsed.SERVICE_ROLE_KEY;

const envPath = 'C:\\Users\\Acer\\Downloads\\aruna_extracted_v2\\aruna\\.env.local';
const envContent = fs.readFileSync(envPath, 'utf8');
const updated = envContent.replace(/SUPABASE_SERVICE_ROLE_KEY=.*/, `SUPABASE_SERVICE_ROLE_KEY=${key}`);
fs.writeFileSync(envPath, updated);

console.log('Updated .env.local with SERVICE_ROLE_KEY');
console.log('Key length:', key.length);
console.log('First 50:', key.substring(0, 50));