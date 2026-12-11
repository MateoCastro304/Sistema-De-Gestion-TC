import { Factory } from '../../domain/entities/factory';

/** Una fábrica con la cantidad de encargados activos que tiene (el recurso fábrica de la API). */
export type FactoryWithManagerCount = {
  factory: Factory;
  activeManagerCount: number;
};
