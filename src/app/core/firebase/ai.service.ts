import { inject, Service } from '@angular/core';
import type { Part, TemplateGenerativeModel, TemplateRequest } from 'firebase/ai';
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

  async generateResponse(request: TemplateRequest): Promise<Part | undefined> {
    console.log('Request', request);
    return Promise.resolve(undefined);
  }

  async generateInlineData(request: TemplateRequest): Promise<string> {
    console.log('Request', request);
    return Promise.resolve('');
  }
}
