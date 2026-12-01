import { exec } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execAsync = promisify(exec);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const firebaseDir = path.resolve(__dirname, '..');
const projectRootDir = path.resolve(firebaseDir, '..');
const envPath = path.resolve(firebaseDir, '.env');
const outputPath = path.resolve(__dirname, '../../public/firebase.config.json');

/**
 * Fetches Firebase Web App SDK configuration dynamically using Firebase CLI.
 */
async function fetchSdkConfigViaCli() {
  console.log('Querying Firebase CLI for Web App...');

  // List web apps to locate appId
  const { stdout: listStdout } = await execAsync('npx firebase apps:list WEB --json --project default', {
    cwd: projectRootDir,
  });

  const listResponse = JSON.parse(listStdout);
  const apps = listResponse?.result || [];

  if (apps.length === 0) {
    throw new Error('No Web Apps found in this Firebase project. Please create a Web App first.');
  }

  if (apps.length > 1) {
    const availableNames = apps.map((app) => `"${app.displayName || app.appId}"`).join(', ');
    throw new Error(
      `Multiple Web Apps found [${availableNames}]. Please use a single-app project or delete the extra Web App(s).`,
    );
  }

  const { appId, displayName } = apps[0];
  console.log(`Found Web App "${displayName || appId}" with appId: ${appId}. Fetching SDK configuration...`);

  const { stdout: sdkStdout } = await execAsync(`npx firebase apps:sdkconfig WEB ${appId} --json --project default`, {
    cwd: projectRootDir,
  });

  const sdkResponse = JSON.parse(sdkStdout);
  const sdkConfig = sdkResponse?.result?.sdkConfig;

  if (!sdkConfig) {
    throw new Error(`Failed to retrieve SDK configuration for appId: ${appId}`);
  }

  return {
    apiKey: sdkConfig.apiKey,
    authDomain: sdkConfig.authDomain,
    projectId: sdkConfig.projectId,
    storageBucket: sdkConfig.storageBucket,
    messagingSenderId: sdkConfig.messagingSenderId,
    appId: sdkConfig.appId,
  };
}

try {
  let app;
  let appCheckDebugToken = '';

  if (fs.existsSync(envPath)) {
    // 1. If .env exists: load it and use Firebase CLI
    process.loadEnvFile(envPath);
    console.log('Success: Loaded .env file');

    appCheckDebugToken = process.env.APP_FIREBASE_APPCHECK_DEBUG_TOKEN || '';
    app = await fetchSdkConfigViaCli();
  } else {
    // 2. Otherwise: parse process.env.APP_FIREBASE_CONFIG (injected by App Hosting)
    console.log('Warning: .env file does not exist. Using process.env to construct config object');

    const rawConfig = process.env.APP_FIREBASE_CONFIG;
    if (!rawConfig || rawConfig.trim() === '') {
      throw new Error('APP_FIREBASE_CONFIG environment variable is missing or empty.');
    }

    let parsedConfig;
    try {
      parsedConfig = JSON.parse(rawConfig);
    } catch (parseError) {
      throw new Error(`Failed to parse APP_FIREBASE_CONFIG as JSON: ${parseError.message}`);
    }

    app = parsedConfig.app ?? {
      apiKey: parsedConfig.apiKey,
      authDomain: parsedConfig.authDomain,
      projectId: parsedConfig.projectId,
      storageBucket: parsedConfig.storageBucket,
      messagingSenderId: parsedConfig.messagingSenderId,
      appId: parsedConfig.appId,
    };

    appCheckDebugToken = parsedConfig.appCheckDebugToken || process.env.APP_FIREBASE_APPCHECK_DEBUG_TOKEN || '';

    // Validate that required keys are present
    const requiredKeys = ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
    const missing = requiredKeys.filter((key) => !app?.[key] || app[key].startsWith('<'));

    if (missing.length > 0) {
      throw new Error(`The following SDK keys are missing or invalid in APP_FIREBASE_CONFIG: ${missing.join(', ')}`);
    }
  }

  const config = {
    app,
    appCheckDebugToken,
  };

  fs.writeFileSync(outputPath, `${JSON.stringify(config, null, 2)}\n`, 'utf-8');
  console.log(`Successfully generated ${outputPath}`);
} catch (error) {
  console.error('❌ Error generating firebase.config.json:', error.message);
  process.exit(1);
}
