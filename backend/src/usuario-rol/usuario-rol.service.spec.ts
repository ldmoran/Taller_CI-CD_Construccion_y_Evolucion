import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UsuarioRolService } from './usuario-rol.service';
import { UsuarioRol } from './entities/usuario-rol.entity';
import { Usuario } from '../usuario/entities/usuario.entity';
import { Rol } from '../rol/entities/rol.entity';

type Mock = jest.Mock<(...args: any[]) => any>;

describe('UsuarioRolService', () => {
  let service: UsuarioRolService;
  let urRepo: {
    create: Mock;
    save: Mock;
    find: Mock;
    findOneBy: Mock;
    remove: Mock;
  };
  let usuarioRepo: { findOneBy: Mock };
  let rolRepo: { findOneBy: Mock };

  const idUsuario = '9b2d7c1e-3f4a-4c5b-8d6e-1a2b3c4d5e6f';
  const idRol = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
  const idAsignacion = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
  const idInexistente = '00000000-0000-0000-0000-000000000000';
  const dto = { id_usuario: idUsuario, id_rol: idRol };
  const asignacion: UsuarioRol = {
    id_usuario_rol: idAsignacion,
    id_usuario: idUsuario,
    id_rol: idRol,
    fecha_asignacion: new Date('2026-12-01T10:00:00Z'),
    estado: true,
  };

  beforeEach(async () => {
    urRepo = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOneBy: jest.fn(),
      remove: jest.fn(),
    };
    usuarioRepo = { findOneBy: jest.fn() };
    rolRepo = { findOneBy: jest.fn() };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsuarioRolService,
        { provide: getRepositoryToken(UsuarioRol), useValue: urRepo },
        { provide: getRepositoryToken(Usuario), useValue: usuarioRepo },
        { provide: getRepositoryToken(Rol), useValue: rolRepo },
      ],
    }).compile();
    service = module.get<UsuarioRolService>(UsuarioRolService);
  });

  it('A01: asigna un rol a un usuario', async () => {
    usuarioRepo.findOneBy.mockResolvedValue({ id_usuario: idUsuario });
    rolRepo.findOneBy.mockResolvedValue({ id_rol: idRol });
    urRepo.findOneBy.mockResolvedValue(null);
    urRepo.create.mockReturnValue(asignacion);
    urRepo.save.mockResolvedValue(asignacion);

    const resultado = await service.asignar(dto);

    expect(urRepo.create).toHaveBeenCalledWith(dto);
    expect(urRepo.save).toHaveBeenCalledWith(asignacion);
    expect(resultado).toEqual(asignacion);
  });

  it('A02: no asigna si el usuario no existe', async () => {
    usuarioRepo.findOneBy.mockResolvedValue(null);
    await expect(service.asignar(dto)).rejects.toThrow(NotFoundException);
    expect(urRepo.save).not.toHaveBeenCalled();
  });

  it('A03: no asigna si el rol no existe', async () => {
    usuarioRepo.findOneBy.mockResolvedValue({ id_usuario: idUsuario });
    rolRepo.findOneBy.mockResolvedValue(null);
    await expect(service.asignar(dto)).rejects.toThrow(NotFoundException);
    expect(urRepo.save).not.toHaveBeenCalled();
  });

  it('A04: rechaza asignar dos veces el mismo rol al mismo usuario', async () => {
    usuarioRepo.findOneBy.mockResolvedValue({ id_usuario: idUsuario });
    rolRepo.findOneBy.mockResolvedValue({ id_rol: idRol });
    urRepo.findOneBy.mockResolvedValue(asignacion);
    await expect(service.asignar(dto)).rejects.toThrow(ConflictException);
    expect(urRepo.save).not.toHaveBeenCalled();
  });

  it('A05: lista todas las asignaciones', async () => {
    urRepo.find.mockResolvedValue([asignacion]);
    expect(await service.findAll()).toEqual([asignacion]);
    expect(urRepo.find).toHaveBeenCalledWith();
  });

  it('A06: filtra las asignaciones por usuario', async () => {
    urRepo.find.mockResolvedValue([asignacion]);
    await service.findAll(idUsuario);
    expect(urRepo.find).toHaveBeenCalledWith({
      where: { id_usuario: idUsuario },
    });
  });

  it('A07: rechaza un ID de asignación que no existe', async () => {
    urRepo.findOneBy.mockResolvedValue(null);
    await expect(service.findOne(idInexistente)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('A08: desactiva una asignación existente', async () => {
    urRepo.findOneBy.mockResolvedValue({ ...asignacion });
    urRepo.save.mockImplementation((a: object) => Promise.resolve(a));
    const resultado = await service.update(idAsignacion, { estado: false });
    expect(resultado.estado).toBe(false);
  });

  it('A09: revoca una asignación existente', async () => {
    urRepo.findOneBy.mockResolvedValue(asignacion);
    urRepo.remove.mockResolvedValue(asignacion);
    const resultado = await service.revocar(idAsignacion);
    expect(urRepo.remove).toHaveBeenCalledWith(asignacion);
    expect(resultado).toEqual({
      mensaje: `Asignación ${idAsignacion} revocada`,
    });
  });

  it('A10: no revoca si la asignación no existe', async () => {
    urRepo.findOneBy.mockResolvedValue(null);
    await expect(service.revocar(idInexistente)).rejects.toThrow(
      NotFoundException,
    );
    expect(urRepo.remove).not.toHaveBeenCalled();
  });
});
