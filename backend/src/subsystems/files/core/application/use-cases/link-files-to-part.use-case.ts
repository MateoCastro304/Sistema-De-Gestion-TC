import { Injectable } from '@nestjs/common';
import { FileRepository } from '../../domain/ports/file.repository';
import { FileNotFound } from '../../domain/errors/file-not-found.error';

export type LinkFilesToPartInput = { fileIds: string[]; quoteRequestId: number; partId: number };

@Injectable()
export class LinkFilesToPart {
  constructor(private readonly fileRepository: FileRepository) {}

  /**
   * Asocia a la pieza los archivos de la solicitud (D-94). Si alguno no existe, es de otra solicitud o es de otra
   * pieza, rechaza el pedido entero y no guarda nada.
   */
  async execute(input: LinkFilesToPartInput): Promise<void> {
    const ids = [...new Set(input.fileIds)];
    const found = await this.fileRepository.findByIds(ids);

    const files = ids.map((id) => {
      const file = found.find((candidate) => candidate.getId() === id);
      if (!file) {
        throw new FileNotFound(id);
      }
      return file;
    });
    files.forEach((file) => file.linkToPart(input.quoteRequestId, input.partId));

    await this.fileRepository.saveAll(files);
  }
}
