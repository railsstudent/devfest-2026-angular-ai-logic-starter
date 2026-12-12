import { AiService } from '@/core/firebase/ai.service';
import { ConfigService } from '@/core/firebase/config.service';
import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, pattern, readonly, required } from '@angular/forms/signals';
import { VideoSummaryComponent } from './video-summary.component';
import type { VideoSummary } from './video-summary.interface';

const DEFAULT_VIDEO_SUMMARY: VideoSummary = {
  summary: '',
  topic: '',
  tags: [],
};

@Component({
  imports: [FormField, FormRoot, VideoSummaryComponent],
  selector: 'app-summarizer',
  templateUrl: './summarizer.component.html',
})
export default class SummarizerComponent {
  #firebaseService = inject(ConfigService);
  #aiService = inject(AiService);

  summarizerModel = signal({
    url: 'https://www.youtube.com/watch?v=vKJhuW8yaOs',
    mime_type: 'video/mp4',
  });

  videoSummary = signal<VideoSummary>(DEFAULT_VIDEO_SUMMARY);

  hasSummary = computed(() => {
    const summary = this.videoSummary();
    return !!summary.summary || !!summary.topic || summary.tags.length > 0;
  });

  summarizerForm = form(
    this.summarizerModel,
    (schemaPath) => {
      required(schemaPath.url, { message: 'Url is required' });
      pattern(
        schemaPath.url,
        /^(https?:\/\/)?(www\.|m\.)?(youtube\.com\/(watch\?.*v=|shorts\/|embed\/|v\/)|youtu\.be\/)[\w-]{11}([?&].*)?$/,
        {
          message: 'The url is not a valid YouTube URL',
        },
      );
      required(schemaPath.mime_type, { message: 'Mime type is required' });
      readonly(schemaPath.mime_type);
    },
    {
      submission: {
        action: async () => {
          this.videoSummary.set(DEFAULT_VIDEO_SUMMARY);
          try {
            const templateId = this.#firebaseService.appConfig().summarizeTemplateId;
            const generator = this.#aiService.generateResponse<VideoSummary>({
              templateId,
              templateVariables: this.summarizerModel(),
            });

            for await (const update of generator) {
              if (update) {
                const videoSummary = update;
                this.videoSummary.set({
                  topic: videoSummary.topic || '',
                  summary: videoSummary.summary || '',
                  tags: Array.isArray(videoSummary.tags) ? videoSummary.tags : [],
                });
              }
            }
            return undefined;
          } catch (e) {
            console.error(e);
            this.videoSummary.set(DEFAULT_VIDEO_SUMMARY);
            return { kind: 'serverError', message: 'Failed to submit form' };
          }
        },
      },
    },
  );
}
