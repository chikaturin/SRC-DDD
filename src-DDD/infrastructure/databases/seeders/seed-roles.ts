import { DataSource } from "typeorm";
import { Role } from "../entities/Role";
import { ROLE_ENUM } from "../../common/enums/role.enum";

export async function seedDefaultRoles(dataSource: DataSource): Promise<void> {
  const roleRepository = dataSource.getRepository(Role);
  const names = [ROLE_ENUM.STAFF, ROLE_ENUM.MANAGER];
  for (const name of names) {
    const exists = await roleRepository.findOne({ where: { name } });
    if (!exists) {
      const role = roleRepository.create({ name });
      try {
        await roleRepository.save(role);
      } catch {}
    }
  }
}
