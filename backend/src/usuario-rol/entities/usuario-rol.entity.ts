import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

@Entity('usuario_rol')
@Unique('uq_usuario_rol', ['id_usuario', 'id_rol'])
export class UsuarioRol {
  @PrimaryGeneratedColumn('uuid')
  id_usuario_rol: string;

  @Column({ type: 'uuid' })
  id_usuario: string;

  @Column({ type: 'uuid' })
  id_rol: string;

  @CreateDateColumn({ type: 'timestamp' })
  fecha_asignacion: Date;

  @Column({ default: true })
  estado: boolean;
}
