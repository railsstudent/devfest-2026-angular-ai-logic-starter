import { execFile } from 'node:child_process';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const scriptsDir = path.dirname(fileURLToPath(import.meta.url));
const firebaseDir = path.resolve(scriptsDir, '..');
const projectRootDir = path.resolve(firebaseDir, '..');

export const FIREBASE_PATHS = {
  scriptsDir,
  firebaseDir,
  projectRootDir,
  envFile: path.join(firebaseDir, '.env'),
  firebaseConfigOutput: path.join(projectRootDir, 'public', 'firebase.config.json'),
  remoteConfigTemplate: path.join(firebaseDir, 'remote-config-template.json'),
  remoteConfigDefaultsOutput: path.join(projectRootDir, 'public', 'remote-config-defaults.json'),
  generateConfigScript: path.join(scriptsDir, 'generate-firebase-config.mjs'),
};

/**
 * Runs a Firebase CLI command with `--json` and returns the parsed JSON response.
 * Surfaces the structured Firebase CLI error from stdout when the command fails.
 * @param {string[]} args
 * @param {string} [cwd]
 * @returns {Promise<any>}
 */
export async function runFirebaseCliJson(args, cwd = FIREBASE_PATHS.projectRootDir) {
  try {
    const { stdout } = await execFileAsync('npx', ['firebase', ...args], {
      cwd,
      shell: process.platform === 'win32',
    });
    return JSON.parse(stdout);
  } catch (error) {
    if (error.stdout) {
      try {
        const parsed = JSON.parse(error.stdout);
        if (parsed?.error) {
          throw new Error(parsed.error, { cause: error });
        }
      } catch (parseError) {
        if (parseError.cause === error) {
          throw parseError;
        }
      }
    }
    throw error;
  }
}

/**
 * Resolves the single Firebase Web App in the default project via Firebase CLI.
 * @param {string} [cwd]
 * @returns {Promise<{ appId: string, displayName?: string }>}
 */
export async function getSingleWebApp(cwd = FIREBASE_PATHS.projectRootDir) {
  console.log('Querying Firebase CLI for Web App...');

  const listResponse = await runFirebaseCliJson(['apps:list', 'WEB', '--json', '--project', 'default'], cwd);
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

  return apps[0];
}
