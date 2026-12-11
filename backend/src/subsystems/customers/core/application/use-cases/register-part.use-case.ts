import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { Part, NewPartMode } from '../../domain/entities/part.entity';
import { PartKey } from '../../domain/value-objects/part-key.vo';
import { PartRepository } from '../../domain/ports/part.repository';
import { FactoryRepository } from '../../domain/ports/factory.repository';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';
import { PartInternalCodeTaken } from '../../domain/errors/part-internal-code-taken.error';
import { PartNotFound } from '../../domain/errors/part-not-found.error';

const MAX_INTERNAL_CODE_ATTEMPTS = 3;
import { PartValidationError } from '../../domain/errors/part-validation.error';

/** La pieza del ítem: una que ya existe en la fábrica, o los datos para registrar una nueva. */
export type RegisterPartInput = {
  factoryId: number;
  createdByUserId: number;
  part:
    | { mode: 'EXISTING'; partId: number }
    | {
        mode: NewPartMode;
        drawingNumber?: string | null;
        revision?: string | null;
        variant?: string | null;
        name?: string | null;
      };
};

@Injectable()
export class RegisterPart {
  constructor(
    private readonly partRepository: PartRepository,
    private readonly factoryRepository: FactoryRepository,
    private readonly clock: ClockPort,
  ) {}

  /** Devuelve la pieza existente o registra la nueva en la fábrica (CU-14.1, RN06, RN07). */
  async execute(input: RegisterPartInput): Promise<Part> {
    const factory = await this.factoryRepository.findById(input.factoryId);
    if (!factory) {
      throw new FactoryNotFound(input.factoryId);
    }

    if (input.part.mode === 'EXISTING') {
      return await this.existingPart(input.factoryId, input.part.partId);
    }

    // Dos altas simultáneas de piezas sin plano pueden tomar el mismo correlativo: la base rechaza una y se
    // vuelve a calcular.
    const request = input.part;
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.registerNew(input, request, factory.getCode());
      } catch (error) {
        if (!(error instanceof PartInternalCodeTaken) || attempt >= MAX_INTERNAL_CODE_ATTEMPTS) {
          throw error;
        }
      }
    }
  }

  private async registerNew(
    input: RegisterPartInput,
    request: Exclude<RegisterPartInput['part'], { mode: 'EXISTING' }>,
    factoryCode: string,
  ): Promise<Part> {
    const drawingKey = PartKey.of(request.drawingNumber).getValue();
    const isWithoutDrawing = request.mode === 'NEW_WITHOUT_DRAWING';
    const sameDrawing =
      isWithoutDrawing || drawingKey === ''
        ? []
        : await this.partRepository.findByDrawingKey(input.factoryId, drawingKey);
    const nextInternalSequence = isWithoutDrawing ? await this.partRepository.nextInternalSequence(input.factoryId) : 1;

    const part = Part.register(
      {
        ...request,
        factoryId: input.factoryId,
        factoryCode,
        createdByUserId: input.createdByUserId,
        now: this.clock.now(),
      },
      { sameDrawing, nextInternalSequence },
    );
    return await this.partRepository.save(part);
  }

  private async existingPart(factoryId: number, partId: number): Promise<Part> {
    const part = await this.partRepository.findById(partId);
    if (!part) {
      throw new PartNotFound(partId);
    }
    if (!part.belongsToFactory(factoryId)) {
      throw new PartValidationError('part.partId', 'La pieza no es de la fábrica de la solicitud.');
    }
    return part;
  }
}
