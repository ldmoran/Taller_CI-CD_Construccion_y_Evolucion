import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { RolService } from './rol.service';
import { Rol } from './entities/rol.entity';

type Mock = jest.Mock<(...args: any[]) => any>;

function errorPostgres(codigo: string): QueryFailedError {
  return new QueryFailedError(
    'SQL',
    [],
    Object.assign(new Error('error bd'), { code: codigo }),
  );
}

describe('RolService', () => {
  let service: RolService;
  let repo: {
    create: Mock;
    save: Mock;
    find: Mock;
    findOneBy: Mock;
    remove: Mock;
  };

  const rolEjemplo: Rol = {
    id_rol: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    nombre: 'ADMIN',
    descripcion: 'Administrador del sistema',
    estado: true,
  };
  const idInexistente = '00000000-0000-0000-0000-000000000000';

  beforeEach(async () => {
    repo = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
      findOneBy: jest.fn(),
      remove: jest.fn(),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolService,
        { provide: getRepositoryToken(Rol), useValue: repo },
      ],
    }).compile();
    service = module.get<RolService>(RolService);
  });

  it('R01: crea y guarda un rol', async () => {
    repo.create.mockReturnValue(rolEjemplo);
    repo.save.mockResolvedValue(rolEjemplo);
    const resultado = await service.create({
      nombre: 'ADMIN',
      descripcion: 'Administrador del sistema',
    });
    expect(repo.save).toHaveBeenCalledWith(rolEjemplo);
    expect(resultado).toEqual(rolEjemplo);
  });

  it('R02: responde conflicto si el nombre del rol ya existe', async () => {
    repo.create.mockReturnValue(rolEjemplo);
    repo.save.mockRejectedValue(errorPostgres('23505'));
    await expect(service.create({ nombre: 'ADMIN' })).rejects.toThrow(
      ConflictException,
    );
  });

  it('R03: lista los roles', async () => {
    repo.find.mockResolvedValue([rolEjemplo]);
    expect(await service.findAll()).toEqual([rolEjemplo]);
  });

  it('R04: devuelve el rol cuando el ID existe', async () => {
    repo.findOneBy.mockResolvedValue(rolEjemplo);
    expect(await service.findOne(rolEjemplo.id_rol)).toEqual(rolEjemplo);
  });

  it('R05: rechaza un ID de rol que no existe', async () => {
    repo.findOneBy.mockResolvedValue(null);
    await expect(service.findOne(idInexistente)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('R06: actualiza la descripción de un rol existente', async () => {
    const existente: Rol = { ...rolEjemplo };
    const actualizado: Rol = {
      ...rolEjemplo,
      descripcion: 'Nueva descripción',
    };
    repo.findOneBy.mockResolvedValue(existente);
    repo.save.mockResolvedValue(actualizado);
    const resultado = await service.update(rolEjemplo.id_rol, {
      descripcion: 'Nueva descripción',
    });
    expect(repo.save).toHaveBeenCalledWith(actualizado);
    expect(resultado.descripcion).toBe('Nueva descripción');
  });

  it('R07: no actualiza si el rol no existe', async () => {
    repo.findOneBy.mockResolvedValue(null);
    await expect(
      service.update(idInexistente, { descripcion: 'x' }),
    ).rejects.toThrow(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('R08: elimina un rol existente', async () => {
    repo.findOneBy.mockResolvedValue(rolEjemplo);
    repo.remove.mockResolvedValue(rolEjemplo);
    const resultado = await service.remove(rolEjemplo.id_rol);
    expect(repo.remove).toHaveBeenCalledWith(rolEjemplo);
    expect(resultado).toEqual({
      mensaje: `Rol ${rolEjemplo.id_rol} eliminado`,
    });
  });

  it('R09: no elimina si el rol no existe', async () => {
    repo.findOneBy.mockResolvedValue(null);
    await expect(service.remove(idInexistente)).rejects.toThrow(
      NotFoundException,
    );
    expect(repo.remove).not.toHaveBeenCalled();
  });

  it('R10: responde conflicto si el rol está asignado a algún usuario (clave foránea)', async () => {
    repo.findOneBy.mockResolvedValue(rolEjemplo);
    repo.remove.mockRejectedValue(errorPostgres('23503'));
    await expect(service.remove(rolEjemplo.id_rol)).rejects.toThrow(
      ConflictException,
    );
  });
});
