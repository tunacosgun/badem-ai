import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { PreviewService } from './preview.service';

@Controller('preview')
export class PreviewController {
  constructor(private readonly previewService: PreviewService) {}

  @Get(':projectId')
  getPreview(@Param('projectId', ParseUUIDPipe) projectId: string) {
    return this.previewService.getPreviewUrl(projectId);
  }
}
