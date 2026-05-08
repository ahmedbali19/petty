import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { MessagesService } from './messages.service';
import { MessageType } from '@prisma/client';

@WebSocketGateway({ cors: { origin: process.env.FRONTEND_URL || 'http://localhost:3000' } })
export class MessagesGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private readonly messagesService: MessagesService) {}

  handleConnection(client: Socket) {
    console.log(`[WS] Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`[WS] Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join_booking')
  handleJoinBooking(
    @MessageBody() data: { bookingId: string; userId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.join(`booking:${data.bookingId}`);
    client.emit('joined', { room: `booking:${data.bookingId}` });
  }

  @SubscribeMessage('leave_booking')
  handleLeaveBooking(
    @MessageBody() data: { bookingId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.leave(`booking:${data.bookingId}`);
  }

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @MessageBody()
    data: { bookingId: string; senderId: string; content: string; messageType?: MessageType },
    @ConnectedSocket() client: Socket,
  ) {
    try {
      const message = await this.messagesService.sendMessage(
        data.bookingId,
        data.senderId,
        data.content,
        data.messageType || MessageType.TEXT,
      );
      this.server.to(`booking:${data.bookingId}`).emit('new_message', message);
      return { success: true, message };
    } catch (err: any) {
      client.emit('message_error', { error: err.message });
    }
  }

  emitToBooking(bookingId: string, event: string, data: any) {
    this.server.to(`booking:${bookingId}`).emit(event, data);
  }
}
