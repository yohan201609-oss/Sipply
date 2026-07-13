import { Logger } from "@nestjs/common";
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";

/** Canal en tiempo real por tenant (`join tenant:<id>` desde el cliente). */
@WebSocketGateway({
  cors: { origin: process.env.CORS_ORIGIN?.split(",") ?? true, credentials: true },
  namespace: "/realtime",
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  handleConnection(client: Socket) {
    this.logger.log(`Cliente conectado: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Cliente desconectado: ${client.id}`);
  }

  @SubscribeMessage("join")
  handleJoin(@ConnectedSocket() client: Socket, @MessageBody() body: { tenantId?: string }) {
    const tenantId = body?.tenantId?.trim();
    if (!tenantId) return { ok: false };
    void client.join(`tenant:${tenantId}`);
    this.logger.log(`Cliente ${client.id} unido a tenant:${tenantId}`);
    return { ok: true, room: `tenant:${tenantId}` };
  }

  emitToTenant(tenantId: string, event: string, payload: unknown) {
    this.server.to(`tenant:${tenantId}`).emit(event, payload);
  }
}
