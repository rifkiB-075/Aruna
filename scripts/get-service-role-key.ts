import { execSync } from 'child_process';
const output = execSync('npx supabase status --output json 2>/dev/null', { encoding: 'utf8', cwd: 'C:\\Users\\Acer\\Downloads\\aruna_extracted_v2\\aruna' });
const parsed = JSON.parse(output);
console.log(parsed.SERVICE_ROLE_KEY);