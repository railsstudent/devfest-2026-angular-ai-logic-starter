import { Component, input } from '@angular/core';
import type { VideoSummary } from './video-summary.interface';

@Component({
  selector: 'app-video-summary',
  templateUrl: './video-summary.component.html',
})
export class VideoSummaryComponent {
  videoSummary = input.required<VideoSummary>();
}
