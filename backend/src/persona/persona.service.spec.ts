import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PersonaService } from './persona.service';
import { Persona } from './entities/persona.entity';
import { CreatePersonaDto } from './dto/create-persona.dto';

describe('PersonaService', () => {
  let service: PersonaService;
  let repo: {
    create: jest.Mock<(...args: any[]) => any>;
    save: jest.Mock<(...args: any[]) => any>;
    find: jest.Mock<(...args: any[]) => any>;
    findOneBy: jest.Mock<(...args: any[]) => any>;
    remove: jest.Mock<(...args: any[]) => any>;
  };

  const personaEjemplo: Persona = {
    id_persona: '550e8400-e29b-41d4-a716-446655440000',
    nombres: 'isabelita',
    apellidos: 'Alvarez',
    identificacion: '1830986533',
    correo: 'isabel.ejemplo@example.com',
    telefono: '0991234567',
    estado: true,
  };

  beforeEach(async () => {
    // Repositorio simulado: se crea de nuevo en cada caso para evitar contaminación.
    repo = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOneBy: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PersonaService,
        { provide: getRepositoryToken(Persona), useValue: repo },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  it('C01: crea y guarda una persona', async () => {
    // ARRANGE
    const dto: CreatePersonaDto = {
      nombres: personaEjemplo.nombres,
      apellidos: personaEjemplo.apellidos,
      identificacion: personaEjemplo.identificacion,
      correo: personaEjemplo.correo,
      telefono: personaEjemplo.telefono,
    };
    repo.create.mockReturnValue(personaEjemplo);
    repo.save.mockResolvedValue(personaEjemplo);
    // ACT
    const resultado = await service.create(dto);
    // ASSERT
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledWith(personaEjemplo);
    expect(resultado).toEqual(personaEjemplo);
  });

  it('C02: propaga el error si save falla (identificación duplicada)', async () => {
    // ARRANGE
    const dto: CreatePersonaDto = {
      nombres: personaEjemplo.nombres,
      apellidos: personaEjemplo.apellidos,
      identificacion: personaEjemplo.identificacion,
      correo: personaEjemplo.correo,
    };
    repo.create.mockReturnValue(personaEjemplo);
    repo.save.mockRejectedValue(new Error('identificacion duplicada'));
    // ACT + ASSERT
    await expect(service.create(dto)).rejects.toThrow(
      'identificacion duplicada',
    );
    expect(repo.create).toHaveBeenCalledWith(dto);
    expect(repo.save).toHaveBeenCalledTimes(1);
  });

  it('C03: lista las personas existentes', async () => {
    // ARRANGE
    repo.find.mockResolvedValue([personaEjemplo]);
    // ACT
    const resultado = await service.findAll();
    // ASSERT
    expect(repo.find).toHaveBeenCalledTimes(1);
    expect(resultado).toEqual([personaEjemplo]);
  });

  it('C04: devuelve una lista vacía si no hay personas', async () => {
    // ARRANGE
    repo.find.mockResolvedValue([]);
    // ACT
    const resultado = await service.findAll();
    // ASSERT
    expect(resultado).toEqual([]);
    expect(resultado).toHaveLength(0);
  });

  it('C05: devuelve la persona cuando el ID existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(personaEjemplo);
    // ACT
    const resultado = await service.findOne(personaEjemplo.id_persona);
    // ASSERT
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_persona: personaEjemplo.id_persona,
    });
    expect(resultado).toEqual(personaEjemplo);
  });

  it('C06: rechaza un ID que no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);

    // ACT + ASSERT
    await expect(
      service.findOne('00000000-0000-0000-0000-000000000000'),
    ).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({
      id_persona: '00000000-0000-0000-0000-000000000000',
    });
  });

  it('C07: actualiza los campos enviados de una persona existente', async () => {
    // ARRANGE (se usa una copia para no modificar personaEjemplo)
    const existente: Persona = { ...personaEjemplo };
    const actualizada: Persona = { ...personaEjemplo, telefono: '0987654321' };
    repo.findOneBy.mockResolvedValue(existente);
    repo.save.mockResolvedValue(actualizada);
    // ACT
    const resultado = await service.update(personaEjemplo.id_persona, {
      telefono: '0987654321',
    });
    // ASSERT
    expect(repo.save).toHaveBeenCalledWith(actualizada);
    expect(resultado.telefono).toBe('0987654321');
  });

  it('C08: no actualiza si el ID no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);
    // ACT + ASSERT
    await expect(
      service.update('00000000-0000-0000-0000-000000000000', {
        telefono: '0987654321',
      }),
    ).rejects.toThrow(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('C09: elimina una persona existente', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(personaEjemplo);
    repo.remove.mockResolvedValue(personaEjemplo);
    // ACT
    const resultado = await service.remove(personaEjemplo.id_persona);
    // ASSERT
    expect(repo.remove).toHaveBeenCalledWith(personaEjemplo);
    expect(resultado).toEqual({
      mensaje: `Persona ${personaEjemplo.id_persona} eliminada`,
    });
  });

  it('C10: no elimina si el ID no existe', async () => {
    // ARRANGE
    repo.findOneBy.mockResolvedValue(null);
    // ACT + ASSERT
    await expect(
      service.remove('00000000-0000-0000-0000-000000000000'),
    ).rejects.toThrow(NotFoundException);
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
