import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { StoredFile } from '../../../core/domain/entities/stored-file.entity';
import { FileRepository } from '../../../core/domain/ports/file.repository';
import { FilePrismaMapper } from './file-prisma.mapper';

@Injectable()
export class PrismaFileRepository implements FileRepository {
  constructor(private readonly clients: PrismaClientProvider) {}

  // Solo los archivos de una solicitud: la tabla guarda también los de otras entidades (FK polimórfica).
  async findByIds(ids: string[]): Promise<StoredFile[]> {
    const rows = await this.clients.current().file.findMany({
      where: { id: { in: ids }, entityType: 'QUOTE_REQUEST', isActive: true },
      include: { previewStatus: true },
    });
    return rows.map((row) => FilePrismaMapper.toDomain(row));
  }

  async saveAll(files: StoredFile[]): Promise<void> {
    for (const file of files) {
      await this.clients.current().file.update({ where: { id: file.getId() }, data: { partId: file.getPartId() } });
    }
  }
}
