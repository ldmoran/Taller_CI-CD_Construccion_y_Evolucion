import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UsuarioRolService } from './usuario-rol.service';
import { CreateUsuarioRolDto } from './dto/create-usuario-rol.dto';
import { UpdateUsuarioRolDto } from './dto/update-usuario-rol.dto';

import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('ADMINISTRADOR')
@Controller('usuario-rol')
export class UsuarioRolController {
  constructor(private readonly usuarioRolService: UsuarioRolService) {}

  @Post()
  asignar(@Body() dto: CreateUsuarioRolDto) {
    return this.usuarioRolService.asignar(dto);
  }

  @Get()
  findAll(
    @Query('id_usuario', new ParseUUIDPipe({ optional: true }))
    idUsuario?: string,
  ) {
    return this.usuarioRolService.findAll(idUsuario);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.usuarioRolService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUsuarioRolDto,
  ) {
    return this.usuarioRolService.update(id, dto);
  }

  @Delete(':id')
  revocar(@Param('id', ParseUUIDPipe) id: string) {
    return this.usuarioRolService.revocar(id);
  }
}
