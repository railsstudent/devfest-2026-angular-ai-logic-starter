import * as fs from 'node:fs';
import { FIREBASE_PATHS, runFirebaseCliJson } from './firebase-cli-utils.mjs';

try {
  // Fetch remote config asynchronously
  const config = await runFirebaseCliJson(['remoteconfig:get', '--json', '--project', 'default']);
  const parameters = config?.result?.parameters;

  // Extract default values from parameters
  const defaults = {};
  if (parameters) {
    for (const [key, paramObj] of Object.entries(parameters)) {
      if (paramObj.defaultValue && paramObj.defaultValue.value !== undefined) {
        defaults[key] = paramObj.defaultValue.value;
      }
    }
  }

  // Write to JSON file
  const outputPath = FIREBASE_PATHS.remoteConfigDefaultsOutput;
  fs.writeFileSync(outputPath, `${JSON.stringify(defaults, null, 2)}\n`, 'utf-8');
  console.log(`Successfully wrote ${outputPath}`);
} catch (error) {
  console.error('Error fetching or parsing remote config:', error.message);
  process.exit(1);
}
