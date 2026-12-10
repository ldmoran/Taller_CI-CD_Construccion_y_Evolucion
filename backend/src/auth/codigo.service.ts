import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

@Injectable()
export class CodigoService {
  private readonly pepper: string;

  constructor(config: ConfigService) {
    this.pepper = config.getOrThrow<string>('OTP_PEPPER');
  }

  /** Código aleatorio de seis dígitos. */
  generar(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  /** Resumen HMAC-SHA-256 del código: es lo único que se guarda en la base. */
  resumen(codigo: string): string {
    return createHmac('sha256', this.pepper).update(codigo).digest('hex');
  }

  /** Compara el código ingresado con el resumen guardado en tiempo constante. */
  coincide(codigo: string, resumen: string): boolean {
    if (!/^\d{6}$/.test(codigo) || !/^[a-f0-9]{64}$/.test(resumen))
      return false;
    const calculado = Buffer.from(this.resumen(codigo), 'hex');
    const guardado = Buffer.from(resumen, 'hex');
    return (
      calculado.length === guardado.length &&
      timingSafeEqual(calculado, guardado)
    );
  }
}
