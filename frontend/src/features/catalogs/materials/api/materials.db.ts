import type { Material } from '../types/material'

/**
 * Tabla de materiales del mock (semilla del prototipo, `semilla().mat`). La
 * lee también el mock de ítems de cotización (HU-14.1): valida el material del
 * ítem y devuelve su nombre y calidad. Se resetea al recargar la página.
 */

const SEED_DATE = '2026-03-12T12:00:00.000Z'

const SEED: [string, string][] = [
  ['Acero', '1010'], ['Acero', '1045'], ['Acero', 'F-24'],
  ['Acero inoxidable', 'AISI 304'], ['Acero inoxidable', 'AISI 316'],
  ['Aluminio', '6061'], ['Aluminio', '7075'],
  ['Bronce', 'SAE 62'], ['Bronce', 'SAE 65'],
  ['Fundición gris', 'FG 20'],
  ['Nylon', 'PA 6'],
  ['POM', 'Acetal'],
  ['Teflón', 'PTFE'],
]

export const materialsDb = {
  materials: SEED.map(([name, quality], index): Material => ({ id: index + 1, name, quality, createdAt: SEED_DATE })),
  nextId: SEED.length + 1,
}

export function findMaterial(id: number): Material | undefined {
  return materialsDb.materials.find((m) => m.id === id)
}
