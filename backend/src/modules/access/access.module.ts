import { Module, type DynamicModule } from '@nestjs/common'
import { AccessController, AccessDatabaseFilter, DesktopGuard } from './access.controller'
import { AccessService, accessConfig, type AccessConfig } from './access.service'
import { InventoryController } from '../inventory/inventory.controller'

@Module({})
export class AccessModule {
  static configure(config: AccessConfig): DynamicModule {
    return {
      module: AccessModule,
      controllers: [AccessController, InventoryController],
      providers: [AccessService, DesktopGuard, AccessDatabaseFilter, { provide: accessConfig, useValue: config }],
    }
  }
}
