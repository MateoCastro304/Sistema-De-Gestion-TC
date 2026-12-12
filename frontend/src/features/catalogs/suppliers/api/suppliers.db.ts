import type { Supplier } from '../types/supplier'

/**
 * Estado mutable del mock: los POST/PATCH/DELETE lo modifican, así la app se
 * comporta como si hubiera un backend. Se resetea al recargar la página.
 */
export const db = {
  suppliers: [
    {
      id: 1,
      legalName: 'Aceros del Sur S.A.',
      cuit: '30-70987654-2',
      supplierType: 'MATERIAL',
      contactName: 'Diego Fernández',
      contactEmail: 'ventas@acerosdelsur.com',
      contactPhone: '+5493514445678',
      address: 'Av. Circunvalación 4500, Córdoba',
      observation: 'Entrega los martes',
      active: true,
      createdAt: '2026-03-11T14:20:00Z',
      updatedAt: '2026-03-11T14:20:00Z',
    },
    {
      id: 2,
      legalName: 'Metalúrgica Rivadavia S.R.L.',
      cuit: '30-71234567-1',
      supplierType: 'PAINT',
      contactName: 'Laura Giménez',
      contactEmail: 'compras@metrivadavia.com.ar',
      contactPhone: '+5491155667788',
      address: 'Rivadavia 2310, Buenos Aires',
      active: true,
      createdAt: '2026-04-02T09:05:00Z',
      updatedAt: '2026-06-18T16:40:00Z',
    },
    {
      id: 3,
      legalName: 'Bronces Industriales Castro',
      cuit: '33-69874521-0',
      supplierType: 'REPLACEMENT',
      contactName: 'Martín Sosa',
      contactEmail: 'info@broncescastro.com',
      contactPhone: '+5493412201199',
      address: 'Parque Industrial Alvear, Rosario',
      active: true,
      createdAt: '2026-05-20T11:00:00Z',
      updatedAt: '2026-05-20T11:00:00Z',
    },
    {
      // Sin contacto ni teléfono: para ver cómo se comporta la tabla
      // cuando faltan los campos opcionales.
      id: 4,
      legalName: 'Insumos Técnicos del Litoral S.A.',
      cuit: '30-71987456-4',
      supplierType: 'PAINT',
      contactEmail: 'pedidos@itlitoral.com.ar',
      address: 'Ruta 11 km 8, Santa Fe',
      active: true,
      createdAt: '2026-06-01T08:30:00Z',
      updatedAt: '2026-06-01T08:30:00Z',
    },
    {
      // Dado de baja: no se lista y responde 404 por id, igual que en
      // el backend.
      id: 5,
      legalName: 'Aluminios Pampa S.R.L.',
      cuit: '30-70112233-6',
      supplierType: 'PROCESS',
      contactName: 'Carla Ibáñez',
      contactPhone: '+5492954338877',
      active: false,
      createdAt: '2026-07-14T13:15:00Z',
      updatedAt: '2026-08-02T10:10:00Z',
    },
    {
      // Sin CUIT: el cuit es opcional. Está acá para ver el guion en la
      // columna del listado y el encabezado sin CUIT en el detalle, sin
      // tener que dar de alta uno a mano en cada recarga.
      id: 6,
      legalName: 'Tornillos y Bulones del Centro',
      supplierType: 'REPLACEMENT',
      contactName: 'Nadia Ruiz',
      contactEmail: 'ventas@tybcentro.com.ar',
      contactPhone: '+5493534152200',
      address: 'Belgrano 145, Villa María',
      active: true,
      createdAt: '2026-08-19T10:45:00Z',
      updatedAt: '2026-08-19T10:45:00Z',
    },
    // Del 7 al 12, los proveedores del prototipo con el mismo número
    // (`semilla().prov`, p7 a p12), con un solo tipo cada uno, como pide el
    // contrato. Los usan los ítems de cotización (HU-14.1): las cotizaciones
    // de ejemplo los nombran y cada paso del ítem tiene a quién elegir.
    {
      id: 7,
      legalName: 'Transporte Mediterráneo',
      cuit: '30-71444555-0',
      supplierType: 'PROCESS',
      contactName: 'Silvia Paz',
      contactEmail: 'logistica@tmediterraneo.com',
      contactPhone: '+5493517773030',
      address: 'Av. Japón 1500, Córdoba',
      active: true,
      createdAt: '2026-06-11T12:00:00Z',
      updatedAt: '2026-06-11T12:00:00Z',
    },
    {
      id: 8,
      legalName: 'Rodamientos Córdoba S.A.',
      cuit: '30-70222111-9',
      supplierType: 'REPLACEMENT',
      contactName: 'Lucas Ríos',
      contactEmail: 'ventas@rodcba.com.ar',
      contactPhone: '+5493515128800',
      address: 'La Rioja 980, Córdoba',
      active: true,
      createdAt: '2026-03-04T12:00:00Z',
      updatedAt: '2026-03-04T12:00:00Z',
    },
    {
      id: 9,
      legalName: 'Hierros Ferreyra',
      cuit: '20-25789456-3',
      supplierType: 'MATERIAL',
      contactName: 'Omar Ferreyra',
      contactPhone: '+5493514339090',
      address: 'Camino a 60 Cuadras km 6, Córdoba',
      active: true,
      createdAt: '2026-08-18T12:00:00Z',
      updatedAt: '2026-08-18T12:00:00Z',
    },
    {
      id: 10,
      legalName: 'Tratamientos Térmicos del Centro',
      cuit: '30-71666777-2',
      supplierType: 'PROCESS',
      contactName: 'Ana Bertoldi',
      contactEmail: 'abertoldi@ttcentro.com',
      contactPhone: '+5493534205566',
      address: 'Parque Industrial, Villa María',
      active: true,
      createdAt: '2026-09-25T12:00:00Z',
      updatedAt: '2026-09-25T12:00:00Z',
    },
    {
      id: 11,
      legalName: 'Abrasivos Norte',
      cuit: '30-70777888-5',
      supplierType: 'MATERIAL',
      contactPhone: '+5493814557070',
      active: true,
      createdAt: '2026-04-30T12:00:00Z',
      updatedAt: '2026-04-30T12:00:00Z',
    },
    {
      id: 12,
      legalName: 'Cromados San Vicente',
      cuit: '27-30111222-8',
      supplierType: 'PROCESS',
      contactName: 'Raúl Medina',
      active: true,
      createdAt: '2026-05-12T12:00:00Z',
      updatedAt: '2026-05-12T12:00:00Z',
    },
  ] as Supplier[],
  nextId: 13,
}

export function findSupplierRow(id: number): Supplier | undefined {
  return db.suppliers.find((s) => s.id === id)
}
