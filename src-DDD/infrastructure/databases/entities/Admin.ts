import { Column, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity({ name: "admins" })
export class Admin {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ length: 20, unique: true })
  phoneNumber!: string;

  @Column({ select: false })
  passwordHash!: string;
}
