import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { QueryFailedError } from 'typeorm';
import { UsuarioService } from './usuario.service';
import { Usuario } from './entities/usuario.entity';
import { Persona } from '../persona/entities/persona.entity';

type Mock = jest.Mock<(...args: any[]) => any>;

function errorPostgres(codigo: string): QueryFailedError {
  return new QueryFailedError(
    'SQL',
    [],
    Object.assign(new Error('error bd'), { code: codigo }),
  );
}

describe('UsuarioService', () => {
  let service: UsuarioService;
  let usuarioRepo: {
    create: Mock;
    save: Mock;
    find: Mock;
    findOneBy: Mock;
    remove: Mock;
  };
  let personaRepo: { findOneBy: Mock };

  const idPersona = '550e8400-e29b-41d4-a716-446655440000';
  const idUsuario = '9b2d7c1e-3f4a-4c5b-8d6e-1a2b3c4d5e6f';
  const idInexistente = '00000000-0000-0000-0000-000000000000';
  const dtoCrear = {
    id_persona: idPersona,
    username: 'ana.perez',
    password: 'Clave12345',
  };

  beforeEach(async () => {
    usuarioRepo = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOneBy: jest.fn(),
      remove: jest.fn(),
    };
    personaRepo = { findOneBy: jest.fn() };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsuarioService,
        { provide: getRepositoryToken(Usuario), useValue: usuarioRepo },
        { provide: getRepositoryToken(Persona), useValue: personaRepo },
      ],
    }).compile();
    service = module.get<UsuarioService>(UsuarioService);
  });

  it('U01: crea el usuario guardando un hash y no la contraseña', async () => {
    personaRepo.findOneBy.mockResolvedValue({ id_persona: idPersona });
    usuarioRepo.create.mockImplementation((datos: object) => datos);
    usuarioRepo.save.mockImplementation((datos: object) =>
      Promise.resolve({ ...datos, id_usuario: idUsuario, estado: true }),
    );

    await service.create(dtoCrear);

    const guardado = usuarioRepo.save.mock.calls[0][0] as {
      password_hash: string;
      password?: string;
    };
    expect(guardado.password).toBeUndefined();
    expect(guardado.password_hash).not.toBe('Clave12345');
    expect(await bcrypt.compare('Clave12345', guardado.password_hash)).toBe(
      true,
    );
  });

  it('U02: la respuesta de create no incluye password_hash', async () => {
    personaRepo.findOneBy.mockResolvedValue({ id_persona: idPersona });
    usuarioRepo.create.mockImplementation((datos: object) => datos);
    usuarioRepo.save.mockImplementation((datos: object) =>
      Promise.resolve({ ...datos, id_usuario: idUsuario, estado: true }),
    );

    const resultado = await service.create(dtoCrear);

    expect(resultado).not.toHaveProperty('password_hash');
    expect(resultado).toHaveProperty('username', 'ana.perez');
  });

  it('U03: no crea el usuario si la persona no existe', async () => {
    personaRepo.findOneBy.mockResolvedValue(null);
    await expect(service.create(dtoCrear)).rejects.toThrow(NotFoundException);
    expect(usuarioRepo.save).not.toHaveBeenCalled();
  });

  it('U04: responde conflicto si el username o la persona ya tienen usuario', async () => {
    personaRepo.findOneBy.mockResolvedValue({ id_persona: idPersona });
    usuarioRepo.create.mockImplementation((datos: object) => datos);
    usuarioRepo.save.mockRejectedValue(errorPostgres('23505'));
    await expect(service.create(dtoCrear)).rejects.toThrow(ConflictException);
  });

  it('U05: rechaza un ID de usuario que no existe', async () => {
    usuarioRepo.findOneBy.mockResolvedValue(null);
    await expect(service.findOne(idInexistente)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('U06: al cambiar la contraseña se guarda un hash nuevo', async () => {
    const existente = {
      id_usuario: idUsuario,
      id_persona: idPersona,
      username: 'ana.perez',
      estado: true,
    } as Usuario;
    usuarioRepo.findOneBy.mockResolvedValue(existente);
    usuarioRepo.save.mockImplementation((u: object) => Promise.resolve(u));

    const resultado = await service.update(idUsuario, {
      password: 'OtraClave987',
    });

    const guardado = usuarioRepo.save.mock.calls[0][0] as {
      password_hash: string;
    };
    expect(await bcrypt.compare('OtraClave987', guardado.password_hash)).toBe(
      true,
    );
    expect(resultado).not.toHaveProperty('password_hash');
  });

  it('U07: actualiza el username sin tocar la contraseña', async () => {
    const existente = {
      id_usuario: idUsuario,
      id_persona: idPersona,
      username: 'ana.perez',
      estado: true,
    } as Usuario;
    usuarioRepo.findOneBy.mockResolvedValue(existente);
    usuarioRepo.save.mockImplementation((u: object) => Promise.resolve(u));

    const resultado = await service.update(idUsuario, { username: 'ana.p' });

    const guardado = usuarioRepo.save.mock.calls[0][0] as {
      password_hash?: string;
    };
    expect(guardado.password_hash).toBeUndefined();
    expect(resultado.username).toBe('ana.p');
  });

  it('U08: no actualiza si el usuario no existe', async () => {
    usuarioRepo.findOneBy.mockResolvedValue(null);
    await expect(
      service.update(idInexistente, { username: 'x' }),
    ).rejects.toThrow(NotFoundException);
    expect(usuarioRepo.save).not.toHaveBeenCalled();
  });

  it('U09: elimina un usuario existente', async () => {
    const existente = { id_usuario: idUsuario } as Usuario;
    usuarioRepo.findOneBy.mockResolvedValue(existente);
    usuarioRepo.remove.mockResolvedValue(existente);
    const resultado = await service.remove(idUsuario);
    expect(usuarioRepo.remove).toHaveBeenCalledWith(existente);
    expect(resultado).toEqual({ mensaje: `Usuario ${idUsuario} eliminado` });
  });

  it('U10: responde conflicto si el usuario tiene roles asignados (clave foránea)', async () => {
    usuarioRepo.findOneBy.mockResolvedValue({
      id_usuario: idUsuario,
    });
    usuarioRepo.remove.mockRejectedValue(errorPostgres('23503'));
    await expect(service.remove(idUsuario)).rejects.toThrow(ConflictException);
  });
});
