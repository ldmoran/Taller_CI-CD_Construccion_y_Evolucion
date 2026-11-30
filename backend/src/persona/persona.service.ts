import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto';
import { UpdatePersonaDto } from './dto/update-persona.dto';
import { Persona } from './entities/persona.entity';

@Injectable()
export class PersonaService {
  constructor(
    @InjectRepository(Persona)
    private readonly personaRepository: Repository<Persona>,
  ) {}

  create(dto: CreatePersonaDto) {
    return this.personaRepository.save(this.personaRepository.create(dto));
  }

  findAll() {
    return this.personaRepository.find();
  }

  async findOne(id: string) {
    const persona = await this.personaRepository.findOneBy({ id_persona: id });
    if (!persona) throw new NotFoundException(`Persona ${id} no encontrada`);
    return persona;
  }

  async update(id: string, dto: UpdatePersonaDto) {
    const persona = await this.findOne(id);
    return this.personaRepository.save(Object.assign(persona, dto));
  }

  async remove(id: string) {
    const persona = await this.findOne(id);
    await this.personaRepository.remove(persona);
    return { mensaje: `Persona ${id} eliminada` };
  }
}
