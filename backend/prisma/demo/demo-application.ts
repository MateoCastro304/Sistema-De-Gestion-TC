import type { INestApplicationContext } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SchedulerRegistry } from '@nestjs/schedule';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service';

/**
 * La aplicación sin servidor HTTP, para que la demo cargue los datos con los casos de uso reales y no escriba a mano
 * costos, números ni estados.
 */
export class DemoApplication {
  private constructor(private readonly context: INestApplicationContext) {}

  static async start(): Promise<DemoApplication> {
    const context = await NestFactory.createApplicationContext(AppModule, {
      logger: ['error', 'warn'],
      abortOnError: false,
    });
    // Las tareas programadas no corren mientras se carga la demo: lo que vence o se demora lo dispara la demo.
    context
      .get(SchedulerRegistry)
      .getCronJobs()
      .forEach((job) => void job.stop());
    return new DemoApplication(context);
  }

  /** Un caso de uso o un puerto de cualquier módulo. */
  get<T>(token: abstract new (...args: never[]) => T): T {
    return this.context.get<T>(token);
  }

  get database(): PrismaService {
    return this.get(PrismaService);
  }

  /** El id de uno de los usuarios de desarrollo. */
  async userId(username: string): Promise<number> {
    const user = await this.database.user.findUnique({ where: { username } });
    if (!user) throw new Error(`Falta el usuario de desarrollo "${username}".`);
    return user.id;
  }

  async close(): Promise<void> {
    await this.context.close();
  }
}
