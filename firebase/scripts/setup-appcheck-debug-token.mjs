import { execFile } from 'node:child_process';
import * as fs from 'node:fs';
import { promisify } from 'node:util';
import { FIREBASE_PATHS, getSingleWebApp, runFirebaseCliJson } from './firebase-cli-utils.mjs';

const execFileAsync = promisify(execFile);

const envPath = FIREBASE_PATHS.envFile;
const generateConfigScript = FIREBASE_PATHS.generateConfigScript;

const ENV_KEY = 'APP_FIREBASE_APPCHECK_DEBUG_TOKEN';
const DEFAULT_DISPLAY_NAME = 'devfest-local';

/**
 * Resolves the debug token display name from CLI arguments, defaulting to "devfest-local".
 * Supports both positional (`npm run appcheck:setup -- my-name`) and flag (`--display-name my-name`).
 * @param {string[]} args
 * @returns {string}
 */
function resolveDisplayName(args) {
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--display-name' && args[i + 1]) {
      return args[i + 1].trim() || DEFAULT_DISPLAY_NAME;
    }
    if (arg.startsWith('--display-name=')) {
      return arg.slice('--display-name='.length).trim() || DEFAULT_DISPLAY_NAME;
    }
    if (!arg.startsWith('-')) {
      return arg.trim() || DEFAULT_DISPLAY_NAME;
    }
  }
  return DEFAULT_DISPLAY_NAME;
}

/**
 * Creates or updates APP_FIREBASE_APPCHECK_DEBUG_TOKEN in firebase/.env.
 * @param {string} token
 */
function upsertEnvToken(token) {
  const entry = `${ENV_KEY}="${token}"`;
  const existingContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf-8') : '';
  const lines = existingContent === '' ? [] : existingContent.split(/\r?\n/);

  // Remove trailing empty line so we don't accumulate blank lines when appending
  if (lines.length > 0 && lines.at(-1) === '') {
    lines.pop();
  }

  const keyPattern = new RegExp(`^\\s*${ENV_KEY}=`);
  const existingIndex = lines.findIndex((line) => keyPattern.test(line));

  if (existingIndex === -1) {
    lines.push(entry);
  } else {
    lines[existingIndex] = entry;
  }

  fs.writeFileSync(envPath, `${lines.join('\n')}\n`, 'utf-8');
  console.log(`Updated ${ENV_KEY} in ${envPath}`);
}

try {
  const displayNameArg = resolveDisplayName(process.argv.slice(2));
  const { appId, displayName } = await getSingleWebApp();
  console.log(
    `Found Web App "${displayName || appId}" with appId: ${appId}. Creating App Check debug token "${displayNameArg}"...`,
  );

  const response = await runFirebaseCliJson([
    'appcheck:debugtokens:create',
    '--app',
    appId,
    '--display-name',
    displayNameArg,
    '--no-save-local',
    '--project',
    'default',
    '--force',
    '--json',
  ]);
  const token = response?.result;

  if (!token || typeof token !== 'string') {
    throw new Error('Failed to extract App Check debug token from Firebase CLI output.');
  }

  upsertEnvToken(token);

  console.log('Regenerating public/firebase.config.json...');
  const { stdout: configStdout, stderr: configStderr } = await execFileAsync(process.execPath, [generateConfigScript], {
    cwd: FIREBASE_PATHS.projectRootDir,
  });
  if (configStdout) {
    process.stdout.write(configStdout);
  }
  if (configStderr) {
    process.stderr.write(configStderr);
  }
} catch (error) {
  console.error('❌ Error setting up App Check debug token:', error.message);
  process.exit(1);
}
