import { Injectable } from '@nestjs/common';
import { Material } from '../../domain/entities/material.entity';
import { MaterialNotFound } from '../../domain/errors/material-not-found.error';
import { MaterialRepository } from '../../domain/ports/material.repository';

/** Devuelve un material del catálogo por su id. Lo consumen otros subsistemas, como las cotizaciones. */
@Injectable()
export class GetMaterialById {
  constructor(private readonly repository: MaterialRepository) {}

  async execute(id: number): Promise<Material> {
    const material = await this.repository.findById(id);
    if (!material) throw new MaterialNotFound();
    return material;
  }
}
