import { IsBoolean } from 'class-validator';

// Una asignación solo permite activarse o desactivarse; para cambiar de rol se revoca y se asigna otra.
export class UpdateUsuarioRolDto {
  @IsBoolean()
  estado: boolean;
}
