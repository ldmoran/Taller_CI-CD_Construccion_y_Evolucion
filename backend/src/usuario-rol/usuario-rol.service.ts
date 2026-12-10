import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { manejarErrorBD } from '../common/db-errors';
import { Rol } from '../rol/entities/rol.entity';
import { Usuario } from '../usuario/entities/usuario.entity';
import { CreateUsuarioRolDto } from './dto/create-usuario-rol.dto';
import { UpdateUsuarioRolDto } from './dto/update-usuario-rol.dto';
import { UsuarioRol } from './entities/usuario-rol.entity';

const MENSAJE_DUPLICADO = 'El usuario ya tiene asignado ese rol';

@Injectable()
export class UsuarioRolService {
  constructor(
    @InjectRepository(UsuarioRol)
    private readonly usuarioRolRepository: Repository<UsuarioRol>,
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
    @InjectRepository(Rol)
    private readonly rolRepository: Repository<Rol>,
  ) {}

  async asignar(dto: CreateUsuarioRolDto) {
    const usuario = await this.usuarioRepository.findOneBy({
      id_usuario: dto.id_usuario,
    });
    if (!usuario)
      throw new NotFoundException(`Usuario ${dto.id_usuario} no encontrado`);
    const rol = await this.rolRepository.findOneBy({ id_rol: dto.id_rol });
    if (!rol) throw new NotFoundException(`Rol ${dto.id_rol} no encontrado`);

    const existente = await this.usuarioRolRepository.findOneBy({
      id_usuario: dto.id_usuario,
      id_rol: dto.id_rol,
    });
    if (existente) throw new ConflictException(MENSAJE_DUPLICADO);

    try {
      return await this.usuarioRolRepository.save(
        this.usuarioRolRepository.create(dto),
      );
    } catch (error) {
      manejarErrorBD(error, MENSAJE_DUPLICADO);
    }
  }

  findAll(idUsuario?: string) {
    return idUsuario
      ? this.usuarioRolRepository.find({ where: { id_usuario: idUsuario } })
      : this.usuarioRolRepository.find();
  }

  async findOne(id: string) {
    const asignacion = await this.usuarioRolRepository.findOneBy({
      id_usuario_rol: id,
    });
    if (!asignacion)
      throw new NotFoundException(`Asignación ${id} no encontrada`);
    return asignacion;
  }

  async update(id: string, dto: UpdateUsuarioRolDto) {
    const asignacion = await this.findOne(id);
    return this.usuarioRolRepository.save(Object.assign(asignacion, dto));
  }

  async revocar(id: string) {
    const asignacion = await this.findOne(id);
    await this.usuarioRolRepository.remove(asignacion);
    return { mensaje: `Asignación ${id} revocada` };
  }
}
