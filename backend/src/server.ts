import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { ApplicationModule } from './application.module'
import type { AccessConfig } from './modules/access/access.service'

export async function startLocalApi(port: number, config: AccessConfig = {}) {
  const api = await NestFactory.create(ApplicationModule.configure(config), { abortOnError: false, logger: false })
  api.setGlobalPrefix('api')
  const docs = new DocumentBuilder().setTitle('Seline Colección de Melvi Franco').setVersion('0.1.0').build()
  SwaggerModule.setup('api/docs', api, () => SwaggerModule.createDocument(api, docs))

  try {
    await api.listen(port, '127.0.0.1')
    const server: Server = api.getHttpServer()
    const address = server.address() as AddressInfo
    return {
      origin: `http://127.0.0.1:${address.port}`,
      close: () => api.close(),
    }
  } catch (error) {
    await api.close()
    throw error
  }
}
