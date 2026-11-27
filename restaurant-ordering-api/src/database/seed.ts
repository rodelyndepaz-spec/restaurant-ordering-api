import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { Category } from '../categories/category.entity';
import { Role } from '../common/enums/role.enum';
import { Ingredient } from '../ingredients/ingredient.entity';
import { MenuItemIngredient } from '../menu-items/menu-item-ingredient.entity';
import { MenuItem } from '../menu-items/menu-item.entity';
import { StaffUser } from '../staff-users/staff-user.entity';
import { typeOrmOptions } from './typeorm.options';

const DEFAULT_PASSWORD = 'Password123';

async function run() {
  const ds = await new DataSource({ ...typeOrmOptions(), synchronize: true }).initialize();
  const hash = await bcrypt.hash(DEFAULT_PASSWORD, 10);

  const users: Array<Partial<StaffUser>> = [
    { fullName: 'Rodelyn De Paz', username: 'admin', role: Role.ADMIN, email: 'admin@restaurant.local' },
    { fullName: 'Marie Santos', username: 'manager', role: Role.MANAGER, email: 'manager@restaurant.local' },
    { fullName: 'Ben Cruz', username: 'waiter', role: Role.WAITER },
    { fullName: 'Carlo Reyes', username: 'kitchen', role: Role.KITCHEN },
    { fullName: 'Ana Lim', username: 'cashier', role: Role.CASHIER },
    { fullName: 'Joy Garcia', username: 'inventory', role: Role.INVENTORY },
  ];
  const userRepo = ds.getRepository(StaffUser);
  for (const u of users) {
    if (!(await userRepo.exists({ where: { username: u.username } }))) {
      await userRepo.save(userRepo.create({ ...u, passwordHash: hash }));
    }
  }

  const catRepo = ds.getRepository(Category);
  const categoryData = [
    { categoryName: 'Drinks', description: 'Hot and cold beverages' },
    { categoryName: 'Mains', description: 'Rice meals and main dishes' },
    { categoryName: 'Desserts', description: 'Sweet treats' },
  ];
  const cats: Record<string, Category> = {};
  for (const c of categoryData) {
    cats[c.categoryName] =
      (await catRepo.findOne({ where: { categoryName: c.categoryName } })) ??
      (await catRepo.save(catRepo.create(c)));
  }

  const ingRepo = ds.getRepository(Ingredient);
  const ingredientData = [
    { ingredientName: 'Rice', unit: 'kg', stockQuantity: 50, reorderLevel: 10 },
    { ingredientName: 'Chicken', unit: 'kg', stockQuantity: 20, reorderLevel: 5 },
    { ingredientName: 'Pork', unit: 'kg', stockQuantity: 15, reorderLevel: 5 },
    { ingredientName: 'Egg', unit: 'pcs', stockQuantity: 120, reorderLevel: 30 },
    { ingredientName: 'Coffee Beans', unit: 'kg', stockQuantity: 2, reorderLevel: 3 },
    { ingredientName: 'Milk', unit: 'L', stockQuantity: 12, reorderLevel: 4 },
    { ingredientName: 'Mango', unit: 'kg', stockQuantity: 8, reorderLevel: 2 },
  ];
  const ings: Record<string, Ingredient> = {};
  for (const i of ingredientData) {
    ings[i.ingredientName] =
      (await ingRepo.findOne({ where: { ingredientName: i.ingredientName } })) ??
      (await ingRepo.save(ingRepo.create(i)));
  }

  const menuRepo = ds.getRepository(MenuItem);
  const recipeRepo = ds.getRepository(MenuItemIngredient);
  const menuData: Array<{ name: string; cat: string; price: number; recipe: Array<[string, number]> }> = [
    { name: 'Chicken Adobo', cat: 'Mains', price: 165, recipe: [['Chicken', 0.25], ['Rice', 0.2]] },
    { name: 'Pork Sinigang', cat: 'Mains', price: 185, recipe: [['Pork', 0.3], ['Rice', 0.2]] },
    { name: 'Tapsilog', cat: 'Mains', price: 150, recipe: [['Pork', 0.15], ['Rice', 0.2], ['Egg', 1]] },
    { name: 'Iced Latte', cat: 'Drinks', price: 120, recipe: [['Coffee Beans', 0.02], ['Milk', 0.2]] },
    { name: 'Hot Americano', cat: 'Drinks', price: 95, recipe: [['Coffee Beans', 0.02]] },
    { name: 'Mango Float', cat: 'Desserts', price: 110, recipe: [['Mango', 0.15], ['Milk', 0.05]] },
  ];
  for (const m of menuData) {
    let item = await menuRepo.findOne({ where: { itemName: m.name } });
    if (!item) {
      item = await menuRepo.save(
        menuRepo.create({ itemName: m.name, categoryId: cats[m.cat].categoryId, price: m.price, isAvailable: true }),
      );
      for (const [ingName, qty] of m.recipe) {
        await recipeRepo.save(
          recipeRepo.create({ menuItemId: item.menuItemId, ingredientId: ings[ingName].ingredientId, quantityUsed: qty }),
        );
      }
    }
  }

  await ds.destroy();
  console.log('Seed complete.');
  console.log(`Staff accounts (password for all: ${DEFAULT_PASSWORD}):`);
  console.log('  admin, manager, waiter, kitchen, cashier, inventory');
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
