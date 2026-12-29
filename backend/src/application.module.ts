import { Module, type DynamicModule } from '@nestjs/common'
import { SystemModule } from './modules/system/system.module'
import { AccessModule } from './modules/access/access.module'
import type { AccessConfig } from './modules/access/access.service'

@Module({ imports: [SystemModule] })
export class ApplicationModule {
  static configure(config: AccessConfig): DynamicModule {
    return { module: ApplicationModule, imports: [AccessModule.configure(config)] }
  }
}
