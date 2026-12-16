import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('usuario')
export class Usuario {
  @PrimaryGeneratedColumn('uuid')
  id_usuario: string;

  @Column({ type: 'uuid', unique: true })
  id_persona: string;

  @Column({ length: 50, unique: true })
  username: string;

  // select: false evita que el hash viaje en las consultas normales.
  @Column({ length: 255, select: false })
  password_hash: string;

  @Column({ default: true })
  estado: boolean;

  @Column({ default: false })
  correo_verificado: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  fecha_creacion: Date;
}
