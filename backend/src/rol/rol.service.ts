import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { manejarErrorBD } from '../common/db-errors';
import { CreateRolDto } from './dto/create-rol.dto';
import { UpdateRolDto } from './dto/update-rol.dto';
import { Rol } from './entities/rol.entity';

@Injectable()
export class RolService {
  constructor(
    @InjectRepository(Rol)
    private readonly rolRepository: Repository<Rol>,
  ) {}

  async create(dto: CreateRolDto) {
    try {
      return await this.rolRepository.save(this.rolRepository.create(dto));
    } catch (error) {
      manejarErrorBD(error, 'Ya existe un rol con ese nombre');
    }
  }

  findAll() {
    return this.rolRepository.find();
  }

  async findOne(id: string) {
    const rol = await this.rolRepository.findOneBy({ id_rol: id });
    if (!rol) throw new NotFoundException(`Rol ${id} no encontrado`);
    return rol;
  }

  async update(id: string, dto: UpdateRolDto) {
    const rol = await this.findOne(id);
    try {
      return await this.rolRepository.save(Object.assign(rol, dto));
    } catch (error) {
      manejarErrorBD(error, 'Ya existe un rol con ese nombre');
    }
  }

  async remove(id: string) {
    const rol = await this.findOne(id);
    try {
      await this.rolRepository.remove(rol);
    } catch (error) {
      manejarErrorBD(error, 'No se puede eliminar el rol');
    }
    return { mensaje: `Rol ${id} eliminado` };
  }
}
