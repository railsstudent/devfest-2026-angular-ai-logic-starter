import { DestroyRef, inject, isDevMode, Service, signal } from '@angular/core';
import type { AI } from 'firebase/ai';
import { getAI, AgentPlatformBackend } from 'firebase/ai';
import type { FirebaseApp } from 'firebase/app';
import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import type { RemoteConfig, Unsubscribe } from 'firebase/remote-config';
import { activate, fetchAndActivate, getRemoteConfig, getString, onConfigUpdate } from 'firebase/remote-config';

export interface AppRemoteConfig {
  countryTemplateId: string;
  summarizeTemplateId: string;
}

const SECONDS = 60;
const MILLISECONDS = 1000;
const ONE_HOUR_IN_MILLISECONDS = SECONDS * SECONDS * MILLISECONDS;

@Service()
export class ConfigService {
  #appConfig = signal<AppRemoteConfig>({
    countryTemplateId: '',
    summarizeTemplateId: '',
  });

  appConfig = this.#appConfig.asReadonly();

  #firebaseApp: FirebaseApp | null = null;
  #ai: AI | null = null;

  get app(): FirebaseApp {
    if (!this.#firebaseApp) {
      throw new Error('Firebase App initialization failed');
    }

    return this.#firebaseApp;
  }

  get aiBackend(): AI {
    if (!this.#ai) {
      throw new Error('AI Backend has not created yet');
    }
    return this.#ai;
  }

  async initialize(): Promise<void> {
    throw new Error('Firebase initialization failed');
  }
}
