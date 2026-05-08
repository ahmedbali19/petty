import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PaymentMethod, PaymentStatus, PayoutStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async initiatePayment(bookingId: string, userId: string, method: PaymentMethod) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { owner: true },
    });

    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.ownerId !== userId) throw new ForbiddenException('Not your booking');
    if (booking.status !== 'CONFIRMED') {
      throw new BadRequestException('Booking must be confirmed before payment');
    }

    const existing = await this.prisma.payment.findUnique({ where: { bookingId } });
    if (existing && existing.status === PaymentStatus.CAPTURED) {
      throw new BadRequestException('Payment already captured');
    }

    const payment = await this.prisma.payment.upsert({
      where: { bookingId },
      create: {
        bookingId,
        payerId: userId,
        amount: booking.totalPrice,
        currency: 'TND',
        method,
        status: PaymentStatus.PENDING,
        gateway: this.getGateway(method),
      },
      update: { method, status: PaymentStatus.PENDING, gateway: this.getGateway(method) },
    });

    if (method === PaymentMethod.CARD) {
      // TODO: Integrate Konnect API
      // const konnectResponse = await fetch(`${process.env.KONNECT_BASE_URL}/payments/init`, {
      //   method: 'POST',
      //   headers: { 'x-api-key': process.env.KONNECT_API_KEY, 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     receiverWalletId: process.env.KONNECT_RECEIVER_WALLET_ID,
      //     amount: Math.round(booking.totalPrice * 1000), // millimes
      //     currency: 'TND',
      //     orderId: bookingId,
      //     webhook: `${process.env.API_URL}/api/payments/webhook/konnect`,
      //   })
      // });
      return {
        paymentId: payment.id,
        method,
        paymentUrl: `https://pay.konnect.network/checkout/${payment.id}`,
        instructions: null,
        amount: booking.totalPrice,
      };
    }

    const instructions = this.getPaymentInstructions(method, booking.totalPrice);
    await this.prisma.payment.update({
      where: { id: payment.id },
      data: { status: PaymentStatus.PROCESSING },
    });

    return { paymentId: payment.id, method, paymentUrl: null, instructions, amount: booking.totalPrice };
  }

  private getGateway(method: PaymentMethod): string {
    const map: Record<string, string> = {
      CARD: 'konnect',
      D17: 'd17',
      FLOUCI: 'flouci',
      BANK_TRANSFER: 'manual',
      CASH: 'manual',
    };
    return map[method] || 'manual';
  }

  private getPaymentInstructions(method: PaymentMethod, amount: number) {
    if (method === PaymentMethod.D17) {
      return {
        type: 'D17',
        title: 'Paiement via D17',
        steps: [
          "Ouvrez votre application D17",
          `Envoyez ${amount} TND au numéro: +216 XX XXX XXX`,
          "Capture d'écran du transfert et envoyez-la en message",
          "Notre équipe confirmera votre paiement sous 2h",
        ],
        accountNumber: process.env.D17_ACCOUNT || '+216 XX XXX XXX',
      };
    }
    if (method === PaymentMethod.FLOUCI) {
      return {
        type: 'FLOUCI',
        title: 'Paiement via Flouci',
        steps: [
          "Ouvrez votre application Flouci",
          `Envoyez ${amount} TND au compte: petty@flouci.tn`,
          "Référence: " + Math.random().toString(36).substring(2, 10).toUpperCase(),
          "Notre équipe confirmera sous 2h",
        ],
      };
    }
    if (method === PaymentMethod.BANK_TRANSFER) {
      return {
        type: 'BANK_TRANSFER',
        title: 'Virement bancaire',
        bankName: 'Banque Zitouna',
        rib: 'XX XXX XXXXXXXXXXXXXXXX XX',
        beneficiary: "Pet'ty Tunisia SARL",
        reference: `PTY-${Date.now()}`,
        amount,
        currency: 'TND',
        note: 'Le virement peut prendre 1-2 jours ouvrables',
      };
    }
    return {
      type: 'CASH',
      title: 'Paiement en espèces',
      note: 'Le paiement en espèces sera collecté par notre équipe. Contactez-nous au +216 XX XXX XXX',
    };
  }

  async confirmPayment(paymentId: string, gatewayRef: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { booking: { include: { owner: true, sitter: { include: { user: true } } } } },
    });
    if (!payment) throw new NotFoundException('Payment not found');

    const updated = await this.prisma.payment.update({
      where: { id: paymentId },
      data: { status: PaymentStatus.CAPTURED, capturedAt: new Date(), gatewayRef },
    });

    await this.notificationsService.create(
      payment.booking.ownerId,
      'PAYMENT_RECEIVED',
      'Paiement reçu',
      `Votre paiement de ${payment.amount} TND a été confirmé.`,
      { bookingId: payment.bookingId },
    );

    if (payment.booking.sitter?.userId) {
      await this.notificationsService.create(
        payment.booking.sitter.userId,
        'PAYMENT_RECEIVED',
        'Paiement confirmé',
        `Le paiement pour votre réservation a été confirmé.`,
        { bookingId: payment.bookingId },
      );
    }

    return updated;
  }

  async handleKonnectWebhook(payload: any) {
    // TODO: verify webhook signature from Konnect
    const { payment_ref, status } = payload;
    if (status === 'completed') {
      const payment = await this.prisma.payment.findFirst({
        where: { gatewayRef: payment_ref },
      });
      if (payment) {
        await this.confirmPayment(payment.id, payment_ref);
      }
    }
    return { received: true };
  }

  async getPaymentByBooking(bookingId: string, userId: string) {
    const booking = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    if (!booking) throw new NotFoundException('Booking not found');
    if (booking.ownerId !== userId) {
      const sitter = await this.prisma.sitterProfile.findFirst({
        where: { id: booking.sitterId, userId },
      });
      if (!sitter) throw new ForbiddenException();
    }
    return this.prisma.payment.findUnique({ where: { bookingId } });
  }

  async getPayoutByBooking(bookingId: string) {
    return this.prisma.payout.findUnique({ where: { bookingId } });
  }

  async processPendingPayouts() {
    const today = new Date();
    const pendingPayouts = await this.prisma.payout.findMany({
      where: {
        status: PayoutStatus.PENDING,
        scheduledFor: { lte: today },
      },
      include: { booking: { include: { sitter: { include: { user: true } } } } },
    });

    for (const payout of pendingPayouts) {
      await this.prisma.payout.update({
        where: { id: payout.id },
        data: { status: PayoutStatus.PROCESSING },
      });
      // TODO: trigger actual bank transfer via banking API
      console.log(`[PAYOUT] Processing ${payout.amount} TND for sitter ${payout.sitterId}`);

      if (payout.booking.sitter?.userId) {
        await this.notificationsService.create(
          payout.booking.sitter.userId,
          'PAYOUT_SENT',
          'Virement en cours',
          `Votre virement de ${payout.amount} TND est en cours de traitement.`,
          { payoutId: payout.id },
        );
      }
    }

    return { processed: pendingPayouts.length };
  }
}
