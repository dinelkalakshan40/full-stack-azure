import {
  BadRequestException, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post,
  UploadedFile, UseInterceptors, UsePipes, ValidationPipe, Body, Res,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'node:path';
import { mkdirSync, existsSync } from 'node:fs';
import type { Response } from 'express';
import { CustomersService } from './customers.service';

const uploadDir = process.env.UPLOAD_DIR || 'uploads';
const absoluteUploadDir = join(process.cwd(), uploadDir);
if (!existsSync(absoluteUploadDir)) mkdirSync(absoluteUploadDir, { recursive: true });

const allowed = new Set(['image/png', 'image/jpeg', 'image/webp', 'application/pdf']);

@Controller('customers')
export class CustomersController {
  constructor(private readonly service: CustomersService) {}

  @Get()
  findAll() { return this.service.findAll(); }

  @Get(':id')
  getOne(@Param('id', ParseIntPipe) id: number) { return this.service.getOne(id); }

  @Post()
  create(@Body() body: { name: string; email?: string; phone?: string; company?: string; notes?: string }) {
    return this.service.create(body);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { name?: string; email?: string; phone?: string; company?: string; notes?: string },
  ) {
    return this.service.update(id, body);
  }

  @Post(':id/attachments')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: absoluteUploadDir,
      filename: (_req, file, callback) => {
        const safeExt = extname(file.originalname).toLowerCase();
        callback(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`);
      },
    }),
    limits: { fileSize: (Number(process.env.MAX_FILE_SIZE_MB) || 10) * 1024 * 1024 },
    fileFilter: (_req, file, callback) => {
      if (!allowed.has(file.mimetype)) return callback(new BadRequestException('Only PNG, JPG, WEBP and PDF files are allowed'), false);
      callback(null, true);
    },
  }))
  upload(@Param('id', ParseIntPipe) id: number, @UploadedFile() file: Express.Multer.File) {
    if (!file) throw new BadRequestException('Select a supported file');
    return this.service.addAttachment(id, file);
  }

  @Get('attachments/:attachmentId/download')
  async download(@Param('attachmentId', ParseIntPipe) id: number, @Res() res: Response) {
    const attachment = await this.service.getAttachment(id);
    return res.download(join(absoluteUploadDir, attachment.storedName), attachment.originalName);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}
