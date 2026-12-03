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
    if (!this.#templateModel) {
      this.#templateModel = getTemplateGenerativeModel(this.#firebaseService.aiBackend);
    }
    return this.#templateModel;
  }

  async *generateResponse<T = unknown>(request: TemplateRequest): AsyncGenerator<Partial<T> | undefined> {
    const result = await this.getTemplateModel().generateContentStream(request);

    let accumulatedText = '';
    for await (const chunk of result.stream) {
      accumulatedText = accumulatedText + chunk.text();
      yield this.parseChunkResponse<T>(accumulatedText);
    }

    // streaming is 100% completed. Resolve the final Response promise
    const finalResponse = await result.response;
    if (finalResponse) {
      yield this.parseChunkResponse<T>(finalResponse.text());
    }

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
    const result = await this.getTemplateModel().generateContent(request);
    const response = result.response;

    const parts = response.inlineDataParts();
    if (!parts) {
      return '';
    }

    const imagePart = parts.find((part) => !!part);
    return imagePart ? `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}` : '';
  }
}
