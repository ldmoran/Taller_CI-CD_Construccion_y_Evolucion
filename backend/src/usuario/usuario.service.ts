import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { manejarErrorBD } from '../common/db-errors';
import { Persona } from '../persona/entities/persona.entity';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { Usuario } from './entities/usuario.entity';

const RONDAS_HASH = 10;
const MENSAJE_DUPLICADO =
  'El username ya existe o la persona ya tiene un usuario asociado';

function sinHash(usuario: Usuario): Omit<Usuario, 'password_hash'> {
  const copia: Partial<Usuario> = { ...usuario };
  delete copia.password_hash;
  return copia as Omit<Usuario, 'password_hash'>;
}

@Injectable()
export class UsuarioService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
    @InjectRepository(Persona)
    private readonly personaRepository: Repository<Persona>,
  ) {}

  async create(dto: CreateUsuarioDto) {
    const persona = await this.personaRepository.findOneBy({
      id_persona: dto.id_persona,
    });
    if (!persona) {
      throw new NotFoundException(`Persona ${dto.id_persona} no encontrada`);
    }
    const { password, ...datos } = dto;
    const password_hash = await bcrypt.hash(password, RONDAS_HASH);
    try {
      const guardado = await this.usuarioRepository.save(
        this.usuarioRepository.create({ ...datos, password_hash }),
      );
      return sinHash(guardado);
    } catch (error) {
      manejarErrorBD(error, MENSAJE_DUPLICADO);
    }
  }

  findAll() {
    return this.usuarioRepository.find();
  }

  async findOne(id: string) {
    const usuario = await this.usuarioRepository.findOneBy({ id_usuario: id });
    if (!usuario) throw new NotFoundException(`Usuario ${id} no encontrado`);
    return usuario;
  }

  async update(id: string, dto: UpdateUsuarioDto) {
    const usuario = await this.findOne(id);
    const { password, ...resto } = dto;
    Object.assign(usuario, resto);
    if (password) {
      usuario.password_hash = await bcrypt.hash(password, RONDAS_HASH);
    }
    try {
      return sinHash(await this.usuarioRepository.save(usuario));
    } catch (error) {
      manejarErrorBD(error, MENSAJE_DUPLICADO);
    }
  }

  async remove(id: string) {
    const usuario = await this.findOne(id);
    try {
      await this.usuarioRepository.remove(usuario);
    } catch (error) {
      manejarErrorBD(error, 'No se puede eliminar el usuario');
    }
    return { mensaje: `Usuario ${id} eliminado` };
  }
}
