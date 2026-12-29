import { DemoApplication } from './demo-application';
import { DemoCatalog } from './demo-catalog';
import { DemoClock } from './demo-clock';
import { DemoHistory } from './demo-history';
import { DemoItems } from './demo-items';
import { DemoQuoting } from './demo-quoting';
import { DemoScenarios } from './demo-scenarios';
import { DemoWorkOrders } from './demo-work-orders';

/** Los datos de demo que salen de los casos de uso. Necesita antes los usuarios, las fábricas y los proveedores. */
export class DemoData {
  async load(): Promise<void> {
    const app = await DemoApplication.start();
    const clock = new DemoClock();
    try {
      const catalog = await DemoCatalog.load(app, clock);
      console.log('Catálogos de la demo -> materiales y tipos de proceso listos');

      const quoting = new DemoQuoting(app, clock, new DemoHistory(app.database), new DemoItems(app.database, catalog), {
        receptionId: await app.userId('recepcion'),
        quoterId: await app.userId('cotizacion'),
        otherQuoterId: await app.userId('superadmin'),
      });
      console.log(`Solicitudes de la demo -> cargadas: ${await new DemoScenarios(quoting).load()}`);
      console.log(`Órdenes de trabajo de la demo -> avanzadas: ${await new DemoWorkOrders(app, clock).load()}`);
    } finally {
      clock.restore();
      await app.close();
    }
  }
}
