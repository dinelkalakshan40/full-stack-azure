import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.customer.findMany({
      include: { attachments: { orderBy: { createdAt: 'desc' } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  create(data: { name: string; email?: string; phone?: string; company?: string; notes?: string }) {
    if (!data.name?.trim()) throw new BadRequestException('Customer name is required');
    return this.prisma.customer.create({
      data: {
        name: data.name.trim(),
        email: data.email?.trim() || null,
        phone: data.phone?.trim() || null,
        company: data.company?.trim() || null,
        notes: data.notes?.trim() || null,
      },
      include: { attachments: true },
    });
  }

  async getOne(id: number) {
    const customer = await this.prisma.customer.findUnique({
      where: { id }, include: { attachments: { orderBy: { createdAt: 'desc' } } },
    });
    if (!customer) throw new NotFoundException('Customer not found');
    return customer;
  }

  async update(id: number, data: { name?: string; email?: string; phone?: string; company?: string; notes?: string }) {
    if (data.name !== undefined && !data.name?.trim()) throw new BadRequestException('Customer name is required');
    await this.getOne(id);
    // Omitted fields stay unchanged; empty strings clear optional fields.
    const optional = (value?: string) => (value === undefined ? undefined : value?.trim() || null);
    return this.prisma.customer.update({
      where: { id },
      data: {
        name: data.name?.trim(),
        email: optional(data.email),
        phone: optional(data.phone),
        company: optional(data.company),
        notes: optional(data.notes),
      },
      include: { attachments: { orderBy: { createdAt: 'desc' } } },
    });
  }

  async addAttachment(customerId: number, file: Express.Multer.File) {
    await this.getOne(customerId);
    return this.prisma.attachment.create({
      data: {
        customerId,
        originalName: file.originalname,
        storedName: file.filename,
        mimeType: file.mimetype,
        size: file.size,
      },
    });
  }

  async getAttachment(id: number) {
    const item = await this.prisma.attachment.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('Attachment not found');
    return item;
  }

  async remove(id: number) {
    await this.getOne(id);
    return this.prisma.customer.delete({ where: { id } });
  }
}
