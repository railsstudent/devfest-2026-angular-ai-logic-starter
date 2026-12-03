import { inject, Service } from '@angular/core';
import type { TemplateGenerativeModel, TemplateRequest } from 'firebase/ai';
import { getTemplateGenerativeModel } from 'firebase/ai';
import { jsonrepair } from 'jsonrepair';
import { ConfigService } from './config.service';

@Service()
export class AiService {
  #firebaseService = inject(ConfigService);
  #templateModel: TemplateGenerativeModel | null = null;

  private getTemplateModel(): TemplateGenerativeModel {
    throw new Error('Unable to get template model');
  }

  async *generateResponse<T = unknown>(request: TemplateRequest): AsyncGenerator<Partial<T> | undefined> {
    console.log('Request', request);
    yield undefined;
  }

  private parseChunkResponse<T = unknown>(accumulatedText: string): Partial<T> | undefined {
    try {
      try {
        return JSON.parse(accumulatedText) as Partial<T>;
      } catch (e) {
        return JSON.parse(jsonrepair(accumulatedText)) as Partial<T>;
      }
    } catch (err) {
      return undefined;
    }
  }

  async generateInlineData(request: TemplateRequest): Promise<string> {
    console.log('Request', request);
    return Promise.resolve('');
  }
}
