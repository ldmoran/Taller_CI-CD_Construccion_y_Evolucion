import { ConflictException } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

/**
 * Traduce errores de PostgreSQL a respuestas HTTP:
 * 23505 (valor duplicado) y 23503 (clave foránea) pasan a 409 Conflict.
 * Cualquier otro error se vuelve a lanzar sin cambios.
 */
export function manejarErrorBD(
  error: unknown,
  mensajeDuplicado: string,
): never {
  if (error instanceof QueryFailedError) {
    const codigo = (error as { driverError?: { code?: string } }).driverError
      ?.code;
    if (codigo === '23505') throw new ConflictException(mensajeDuplicado);
    if (codigo === '23503') {
      throw new ConflictException(
        'La operación viola una relación con otro registro (clave foránea)',
      );
    }
  }
  throw error;
}
