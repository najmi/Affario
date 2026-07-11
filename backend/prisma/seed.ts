import { randomBytes, scryptSync } from 'crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

async function main(): Promise<void> {
  const roles = [
    ['00000000-0000-4000-8000-000000000001', 'super_admin', 'Super Admin'],
    ['00000000-0000-4000-8000-000000000002', 'operations_manager', 'Operations Manager'],
    ['00000000-0000-4000-8000-000000000003', 'content_reviewer', 'Content Reviewer'],
    ['00000000-0000-4000-8000-000000000004', 'sales_agent', 'Sales Agent'],
    ['00000000-0000-4000-8000-000000000005', 'support_agent', 'Support Agent'],
    ['00000000-0000-4000-8000-000000000006', 'marketing_manager', 'Marketing Manager'],
    ['00000000-0000-4000-8000-000000000007', 'analyst_viewer', 'Analyst / Viewer'],
    ['00000000-0000-4000-8000-000000000012', 'admin', 'Admin'],
    ['00000000-0000-4000-8000-000000000013', 'merchant_owner', 'Merchant Owner'],
    ['00000000-0000-4000-8000-000000000014', 'merchant_staff', 'Merchant Staff'],
    ['00000000-0000-4000-8000-000000000015', 'user', 'User'],
  ] as const;

  for (const [id, name, displayName] of roles) {
    await prisma.role.upsert({
      where: { name },
      update: { displayName, status: 'active' },
      create: { id, name, displayName, status: 'active' },
    });
  }

  const permissions = [
    ['00000000-0000-4000-8001-000000000001', 'manage_admin_users'],
    ['00000000-0000-4000-8001-000000000002', 'review_deals'],
    ['00000000-0000-4000-8001-000000000003', 'manage_stores'],
    ['00000000-0000-4000-8001-000000000004', 'manage_store_requests'],
    ['00000000-0000-4000-8001-000000000005', 'manage_reports'],
    ['00000000-0000-4000-8001-000000000006', 'manage_campaigns'],
    ['00000000-0000-4000-8001-000000000007', 'manage_placements'],
    ['00000000-0000-4000-8001-000000000008', 'manage_taxonomy'],
    ['00000000-0000-4000-8001-000000000009', 'view_analytics'],
    ['00000000-0000-4000-8001-000000000010', 'view_audit_logs'],
  ] as const;

  for (const [id, key] of permissions) {
    await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { id, key },
    });
  }

  const rolePermissionKeys = new Map<string, string[]>([
    ['super_admin', permissions.map((permission) => permission[1])],
    ['admin', ['review_deals', 'view_audit_logs', 'view_analytics', 'manage_reports']],
    ['operations_manager', permissions.map((permission) => permission[1])],
    ['content_reviewer', ['review_deals', 'view_analytics']],
    ['sales_agent', ['manage_store_requests', 'view_analytics']],
    ['support_agent', ['manage_reports', 'view_analytics']],
    ['marketing_manager', ['manage_campaigns', 'manage_placements', 'view_analytics']],
    ['analyst_viewer', ['view_analytics', 'view_audit_logs']],
    ['merchant_owner', ['view_analytics']],
    ['merchant_staff', ['view_analytics']],
    ['user', []],
  ]);

  for (const [roleName, permissionKeys] of rolePermissionKeys.entries()) {
    const role = await prisma.role.findUniqueOrThrow({ where: { name: roleName } });
    for (const permissionKey of permissionKeys) {
      const permission = await prisma.permission.findUniqueOrThrow({ where: { key: permissionKey } });
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: role.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          roleId: role.id,
          permissionId: permission.id,
        },
      });
    }
  }

  const superAdminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'super_admin' } });
  const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'admin' } });

  await prisma.adminUser.upsert({
    where: { email: 'superadmin@affario.local' },
    update: {
      passwordHash: hashPassword('AffarioAdmin123!'),
      name: 'Affario Super Admin',
      roleId: superAdminRole.id,
      status: 'active',
    },
    create: {
      email: 'superadmin@affario.local',
      passwordHash: hashPassword('AffarioAdmin123!'),
      name: 'Affario Super Admin',
      roleId: superAdminRole.id,
      status: 'active',
    },
  });

  await prisma.adminUser.upsert({
    where: { email: 'admin@affario.local' },
    update: {
      passwordHash: hashPassword('AffarioAdmin123!'),
      name: 'Affario Admin',
      roleId: adminRole.id,
      status: 'active',
    },
    create: {
      email: 'admin@affario.local',
      passwordHash: hashPassword('AffarioAdmin123!'),
      name: 'Affario Admin',
      roleId: adminRole.id,
      status: 'active',
    },
  });

  const categories = [
    ['00000000-0000-4000-8002-000000000001', 'مطاعم ومقاهي', 'restaurants-cafes', 'utensils', 1],
    ['00000000-0000-4000-8002-000000000002', 'تسوق', 'shopping', 'shopping-bag', 2],
    ['00000000-0000-4000-8002-000000000003', 'جمال وعناية', 'beauty-care', 'sparkles', 3],
    ['00000000-0000-4000-8002-000000000004', 'ترفيه وخدمات', 'entertainment-services', 'ticket', 4],
  ] as const;

  for (const [id, nameAr, slug, icon, sortOrder] of categories) {
    await prisma.category.upsert({
      where: { id },
      update: { nameAr, slug, icon, sortOrder, status: 'active' },
      create: { id, nameAr, slug, icon, sortOrder, status: 'active' },
    });
  }

  const approvedPilotCategories = [
    ['00000000-0000-4000-8002-000000000001', 'مقاهي', 'cafes', 'coffee', 1],
    ['00000000-0000-4000-8002-000000000002', 'تسوق يومي', 'daily-shopping', 'shopping-basket', 3],
    ['00000000-0000-4000-8002-000000000003', 'جمال وعناية', 'beauty-care', 'sparkles', 5],
    ['00000000-0000-4000-8002-000000000004', 'خدمات', 'services', 'support-agent', 12],
    ['00000000-0000-4000-8002-000000000005', 'مطاعم', 'restaurants', 'utensils', 2],
    ['00000000-0000-4000-8002-000000000006', 'صحة وصيدليات', 'health-pharmacy', 'pill', 4],
    ['00000000-0000-4000-8002-000000000007', 'حلويات ومخابز', 'bakery-sweets', 'cake', 6],
    ['00000000-0000-4000-8002-000000000008', 'ملابس وأناقة', 'fashion', 'shirt', 7],
    ['00000000-0000-4000-8002-000000000009', 'إلكترونيات', 'electronics', 'headphones', 8],
    ['00000000-0000-4000-8002-000000000010', 'موبايل وكمبيوتر', 'mobile-computer', 'devices', 9],
    ['00000000-0000-4000-8002-000000000011', 'أجهزة منزلية', 'home-appliances', 'kitchen', 10],
    ['00000000-0000-4000-8002-000000000012', 'للبيت', 'home', 'chair', 11],
    ['00000000-0000-4000-8002-000000000013', 'سيارات', 'cars', 'car', 13],
    ['00000000-0000-4000-8002-000000000014', 'رياضة ولياقة', 'fitness', 'dumbbell', 14],
    ['00000000-0000-4000-8002-000000000015', 'ترفيه وتجارب', 'entertainment', 'ticket', 15],
    ['00000000-0000-4000-8002-000000000016', 'تعليم ودورات', 'education', 'school', 16],
    ['00000000-0000-4000-8002-000000000017', 'حيوانات أليفة', 'pets', 'pets', 17],
  ] as const;

  for (const [id, nameAr, slug, icon, sortOrder] of approvedPilotCategories) {
    await prisma.category.upsert({
      where: { id },
      update: { nameAr, slug, icon, sortOrder, status: 'active' },
      create: { id, nameAr, slug, icon, sortOrder, status: 'active' },
    });
  }

  const subcategories = [
    ['00000000-0000-4000-8006-000000000001', '00000000-0000-4000-8002-000000000001', 'قهوة', 'coffee', 1],
    ['00000000-0000-4000-8006-000000000002', '00000000-0000-4000-8002-000000000001', 'مطاعم', 'restaurants', 2],
    ['00000000-0000-4000-8006-000000000003', '00000000-0000-4000-8002-000000000001', 'حلويات', 'desserts', 3],
    ['00000000-0000-4000-8006-000000000004', '00000000-0000-4000-8002-000000000002', 'ملابس', 'clothing', 1],
    ['00000000-0000-4000-8006-000000000005', '00000000-0000-4000-8002-000000000002', 'إلكترونيات', 'electronics', 2],
    ['00000000-0000-4000-8006-000000000006', '00000000-0000-4000-8002-000000000003', 'صالونات', 'salons', 1],
    ['00000000-0000-4000-8006-000000000007', '00000000-0000-4000-8002-000000000003', 'عناية شخصية', 'personal-care', 2],
    ['00000000-0000-4000-8006-000000000008', '00000000-0000-4000-8002-000000000004', 'أنشطة', 'activities', 1],
    ['00000000-0000-4000-8006-000000000009', '00000000-0000-4000-8002-000000000004', 'خدمات', 'services', 2],
  ] as const;

  for (const [id, categoryId, nameAr, slug, sortOrder] of subcategories) {
    await prisma.subcategory.upsert({
      where: { id },
      update: { categoryId, nameAr, slug, sortOrder, status: 'active' },
      create: { id, categoryId, nameAr, slug, sortOrder, status: 'active' },
    });
  }

  const cities = [
    ['00000000-0000-4000-8003-000000000001', 'طرابلس', 10],
    ['00000000-0000-4000-8003-000000000002', 'بنغازي', 20],
    ['00000000-0000-4000-8003-000000000003', 'مصراتة', 30],
  ] as const;

  for (const [id, nameAr, sortOrder] of cities) {
    await prisma.city.upsert({
      where: { id },
      update: { nameAr, sortOrder, status: 'active' },
      create: { id, nameAr, sortOrder, status: 'active' },
    });
  }

  const areas = [
    ['00000000-0000-4000-8004-000000000001', '00000000-0000-4000-8003-000000000001', 'حي الأندلس', 10],
    ['00000000-0000-4000-8004-000000000002', '00000000-0000-4000-8003-000000000001', 'قرقارش', 20],
  ] as const;

  for (const [id, cityId, nameAr, sortOrder] of areas) {
    await prisma.area.upsert({
      where: { id },
      update: { cityId, nameAr, sortOrder, status: 'active' },
      create: { id, cityId, nameAr, sortOrder, status: 'active' },
    });
  }

  const seededStore = await prisma.store.upsert({
    where: { id: '00000000-0000-4000-8007-000000000001' },
    update: {
      nameAr: 'متجر Affario التجريبي',
      normalizedName: 'affario-demo-store',
      categoryId: '00000000-0000-4000-8002-000000000001',
      cityId: '00000000-0000-4000-8003-000000000001',
      areaId: '00000000-0000-4000-8004-000000000001',
      address: 'Tripoli, Libya',
      latitude: '32.8872000',
      longitude: '13.1913000',
      phone: '0912345678',
      whatsapp: '0912345678',
      status: 'active',
    },
    create: {
      id: '00000000-0000-4000-8007-000000000001',
      nameAr: 'متجر Affario التجريبي',
      normalizedName: 'affario-demo-store',
      categoryId: '00000000-0000-4000-8002-000000000001',
      cityId: '00000000-0000-4000-8003-000000000001',
      areaId: '00000000-0000-4000-8004-000000000001',
      address: 'Tripoli, Libya',
      latitude: '32.8872000',
      longitude: '13.1913000',
      phone: '0912345678',
      whatsapp: '0912345678',
      status: 'active',
    },
  });

  const merchantOwner = await prisma.merchantUser.upsert({
    where: { email: 'merchant.owner@affario.local' },
    update: {
      passwordHash: hashPassword('AffarioMerchant123!'),
      name: 'Affario Merchant Owner',
      status: 'active',
    },
    create: {
      email: 'merchant.owner@affario.local',
      phone: '+218910000101',
      passwordHash: hashPassword('AffarioMerchant123!'),
      name: 'Affario Merchant Owner',
      status: 'active',
    },
  });

  const merchantStaff = await prisma.merchantUser.upsert({
    where: { email: 'merchant.staff@affario.local' },
    update: {
      passwordHash: hashPassword('AffarioMerchant123!'),
      name: 'Affario Merchant Staff',
      status: 'active',
    },
    create: {
      email: 'merchant.staff@affario.local',
      phone: '+218910000102',
      passwordHash: hashPassword('AffarioMerchant123!'),
      name: 'Affario Merchant Staff',
      status: 'active',
    },
  });

  await prisma.merchantUserStore.upsert({
    where: {
      merchantUserId_storeId: {
        merchantUserId: merchantOwner.id,
        storeId: seededStore.id,
      },
    },
    update: {
      role: 'owner',
      status: 'active',
    },
    create: {
      merchantUserId: merchantOwner.id,
      storeId: seededStore.id,
      role: 'owner',
      status: 'active',
    },
  });

  await prisma.merchantUserStore.upsert({
    where: {
      merchantUserId_storeId: {
        merchantUserId: merchantStaff.id,
        storeId: seededStore.id,
      },
    },
    update: {
      role: 'staff',
      status: 'active',
    },
    create: {
      merchantUserId: merchantStaff.id,
      storeId: seededStore.id,
      role: 'staff',
      status: 'active',
    },
  });

  const secondStore = await prisma.store.upsert({
    where: { id: '00000000-0000-4000-8007-000000000002' },
    update: {
      nameAr: 'متجر Affario الثاني',
      normalizedName: 'affario-second-demo-store',
      categoryId: '00000000-0000-4000-8002-000000000002',
      cityId: '00000000-0000-4000-8003-000000000001',
      areaId: '00000000-0000-4000-8004-000000000002',
      status: 'active',
    },
    create: {
      id: '00000000-0000-4000-8007-000000000002',
      nameAr: 'متجر Affario الثاني',
      normalizedName: 'affario-second-demo-store',
      categoryId: '00000000-0000-4000-8002-000000000002',
      cityId: '00000000-0000-4000-8003-000000000001',
      areaId: '00000000-0000-4000-8004-000000000002',
      status: 'active',
    },
  });

  const secondMerchantOwner = await prisma.merchantUser.upsert({
    where: { email: 'merchant.second@affario.local' },
    update: {
      passwordHash: hashPassword('AffarioMerchant123!'),
      name: 'Affario Second Merchant Owner',
      status: 'active',
    },
    create: {
      email: 'merchant.second@affario.local',
      phone: '+218910000201',
      passwordHash: hashPassword('AffarioMerchant123!'),
      name: 'Affario Second Merchant Owner',
      status: 'active',
    },
  });

  await prisma.merchantUserStore.upsert({
    where: {
      merchantUserId_storeId: {
        merchantUserId: secondMerchantOwner.id,
        storeId: secondStore.id,
      },
    },
    update: {
      role: 'owner',
      status: 'active',
    },
    create: {
      merchantUserId: secondMerchantOwner.id,
      storeId: secondStore.id,
      role: 'owner',
      status: 'active',
    },
  });

  await prisma.branch.upsert({
    where: { id: '00000000-0000-4000-8008-000000000001' },
    update: {
      storeId: seededStore.id,
      name: 'Affario Demo Main Branch',
      cityId: '00000000-0000-4000-8003-000000000001',
      areaId: '00000000-0000-4000-8004-000000000001',
      address: 'Tripoli, Libya',
      latitude: '32.8872000',
      longitude: '13.1913000',
      phone: '0912345678',
      whatsapp: '0912345678',
      status: 'active',
    },
    create: {
      id: '00000000-0000-4000-8008-000000000001',
      storeId: seededStore.id,
      name: 'Affario Demo Main Branch',
      cityId: '00000000-0000-4000-8003-000000000001',
      areaId: '00000000-0000-4000-8004-000000000001',
      address: 'Tripoli, Libya',
      latitude: '32.8872000',
      longitude: '13.1913000',
      phone: '0912345678',
      whatsapp: '0912345678',
      status: 'active',
    },
  });

  const inactiveStore = await prisma.store.upsert({
    where: { id: '00000000-0000-4000-8007-000000000003' },
    update: {
      nameAr: 'Affario Inactive Store',
      normalizedName: 'affario-inactive-store',
      categoryId: '00000000-0000-4000-8002-000000000001',
      cityId: '00000000-0000-4000-8003-000000000001',
      areaId: '00000000-0000-4000-8004-000000000001',
      status: 'suspended',
    },
    create: {
      id: '00000000-0000-4000-8007-000000000003',
      nameAr: 'Affario Inactive Store',
      normalizedName: 'affario-inactive-store',
      categoryId: '00000000-0000-4000-8002-000000000001',
      cityId: '00000000-0000-4000-8003-000000000001',
      areaId: '00000000-0000-4000-8004-000000000001',
      status: 'suspended',
    },
  });

  await prisma.branch.upsert({
    where: { id: '00000000-0000-4000-8008-000000000003' },
    update: {
      storeId: seededStore.id,
      name: 'Affario Inactive Branch',
      cityId: '00000000-0000-4000-8003-000000000001',
      areaId: '00000000-0000-4000-8004-000000000001',
      address: 'Inactive branch address',
      status: 'inactive',
    },
    create: {
      id: '00000000-0000-4000-8008-000000000003',
      storeId: seededStore.id,
      name: 'Affario Inactive Branch',
      cityId: '00000000-0000-4000-8003-000000000001',
      areaId: '00000000-0000-4000-8004-000000000001',
      address: 'Inactive branch address',
      status: 'inactive',
    },
  });

  await prisma.branch.upsert({
    where: { id: '00000000-0000-4000-8008-000000000002' },
    update: {
      storeId: secondStore.id,
      name: 'Affario Second Store Branch',
      cityId: '00000000-0000-4000-8003-000000000001',
      areaId: '00000000-0000-4000-8004-000000000002',
      address: 'Second merchant demo address',
      phone: '+218910000211',
      status: 'active',
    },
    create: {
      id: '00000000-0000-4000-8008-000000000002',
      storeId: secondStore.id,
      name: 'Affario Second Store Branch',
      cityId: '00000000-0000-4000-8003-000000000001',
      areaId: '00000000-0000-4000-8004-000000000002',
      address: 'Second merchant demo address',
      phone: '+218910000211',
      status: 'active',
    },
  });

  await prisma.deal.upsert({
    where: { id: '00000000-0000-4000-8009-000000000001' },
    update: {
      storeId: seededStore.id,
      branchId: '00000000-0000-4000-8008-000000000001',
      scope: 'branch',
      createdByMerchantUserId: merchantOwner.id,
      title: 'Affario demo draft offer',
      categoryId: '00000000-0000-4000-8002-000000000001',
      discountType: 'percentage',
      discountValue: 20,
      displayDiscountLabel: '20%',
      startDate: new Date('2026-07-01'),
      endDate: new Date('2026-07-31'),
      status: 'draft',
      rejectionReason: null,
      reviewedByAdminUserId: null,
    },
    create: {
      id: '00000000-0000-4000-8009-000000000001',
      storeId: seededStore.id,
      branchId: '00000000-0000-4000-8008-000000000001',
      scope: 'branch',
      createdByMerchantUserId: merchantOwner.id,
      title: 'Affario demo draft offer',
      categoryId: '00000000-0000-4000-8002-000000000001',
      discountType: 'percentage',
      discountValue: 20,
      displayDiscountLabel: '20%',
      startDate: new Date('2026-07-01'),
      endDate: new Date('2026-07-31'),
      status: 'draft',
      rejectionReason: null,
      reviewedByAdminUserId: null,
    },
  });

  await prisma.deal.upsert({
    where: { id: '00000000-0000-4000-8009-000000000002' },
    update: {
      storeId: secondStore.id,
      branchId: '00000000-0000-4000-8008-000000000002',
      scope: 'branch',
      createdByMerchantUserId: secondMerchantOwner.id,
      title: 'Affario second merchant draft offer',
      categoryId: '00000000-0000-4000-8002-000000000002',
      discountType: 'percentage',
      discountValue: 15,
      displayDiscountLabel: '15%',
      startDate: new Date('2026-07-01'),
      endDate: new Date('2026-07-31'),
      status: 'draft',
      rejectionReason: null,
      reviewedByAdminUserId: null,
    },
    create: {
      id: '00000000-0000-4000-8009-000000000002',
      storeId: secondStore.id,
      branchId: '00000000-0000-4000-8008-000000000002',
      scope: 'branch',
      createdByMerchantUserId: secondMerchantOwner.id,
      title: 'Affario second merchant draft offer',
      categoryId: '00000000-0000-4000-8002-000000000002',
      discountType: 'percentage',
      discountValue: 15,
      displayDiscountLabel: '15%',
      startDate: new Date('2026-07-01'),
      endDate: new Date('2026-07-31'),
      status: 'draft',
      rejectionReason: null,
      reviewedByAdminUserId: null,
    },
  });

  await prisma.deal.upsert({
    where: { id: '00000000-0000-4000-8009-000000000003' },
    update: {
      storeId: seededStore.id,
      branchId: '00000000-0000-4000-8008-000000000001',
      scope: 'branch',
      createdByMerchantUserId: merchantOwner.id,
      reviewedByAdminUserId: null,
      title: 'Affario pending review offer',
      categoryId: '00000000-0000-4000-8002-000000000001',
      discountType: 'percentage',
      discountValue: 10,
      displayDiscountLabel: '10%',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2030-12-31'),
      status: 'pending_review',
      rejectionReason: null,
    },
    create: {
      id: '00000000-0000-4000-8009-000000000003',
      storeId: seededStore.id,
      branchId: '00000000-0000-4000-8008-000000000001',
      scope: 'branch',
      createdByMerchantUserId: merchantOwner.id,
      title: 'Affario pending review offer',
      categoryId: '00000000-0000-4000-8002-000000000001',
      discountType: 'percentage',
      discountValue: 10,
      displayDiscountLabel: '10%',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2030-12-31'),
      status: 'pending_review',
    },
  });

  await prisma.deal.upsert({
    where: { id: '00000000-0000-4000-8009-000000000004' },
    update: {
      storeId: seededStore.id,
      branchId: '00000000-0000-4000-8008-000000000001',
      scope: 'branch',
      createdByMerchantUserId: merchantOwner.id,
      title: 'Affario active offer',
      categoryId: '00000000-0000-4000-8002-000000000001',
      discountType: 'percentage',
      discountValue: 30,
      displayDiscountLabel: '30%',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2030-12-31'),
      status: 'active',
      rejectionReason: null,
      isFeatured: true,
      viewsCount: 120,
      shareCount: 20,
      saveCount: 35,
    },
    create: {
      id: '00000000-0000-4000-8009-000000000004',
      storeId: seededStore.id,
      branchId: '00000000-0000-4000-8008-000000000001',
      scope: 'branch',
      createdByMerchantUserId: merchantOwner.id,
      title: 'Affario active offer',
      categoryId: '00000000-0000-4000-8002-000000000001',
      discountType: 'percentage',
      discountValue: 30,
      displayDiscountLabel: '30%',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2030-12-31'),
      status: 'active',
      isFeatured: true,
      viewsCount: 120,
      shareCount: 20,
      saveCount: 35,
    },
  });

  await prisma.deal.upsert({
    where: { id: '00000000-0000-4000-8009-000000000005' },
    update: {
      storeId: seededStore.id,
      branchId: '00000000-0000-4000-8008-000000000001',
      scope: 'branch',
      createdByMerchantUserId: merchantOwner.id,
      title: 'Affario rejected offer',
      categoryId: '00000000-0000-4000-8002-000000000001',
      discountType: 'percentage',
      discountValue: 5,
      displayDiscountLabel: '5%',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2030-12-31'),
      status: 'rejected',
      rejectionReason: 'Seeded review feedback',
      merchantVisibleReviewNote: 'Seeded review feedback',
    },
    create: {
      id: '00000000-0000-4000-8009-000000000005',
      storeId: seededStore.id,
      branchId: '00000000-0000-4000-8008-000000000001',
      scope: 'branch',
      createdByMerchantUserId: merchantOwner.id,
      title: 'Affario rejected offer',
      categoryId: '00000000-0000-4000-8002-000000000001',
      discountType: 'percentage',
      discountValue: 5,
      displayDiscountLabel: '5%',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2030-12-31'),
      status: 'rejected',
      rejectionReason: 'Seeded review feedback',
      merchantVisibleReviewNote: 'Seeded review feedback',
    },
  });

  const publicFixtureDeals = [
    {
      id: '00000000-0000-4000-8009-000000000006',
      storeId: seededStore.id,
      branchId: '00000000-0000-4000-8008-000000000001',
      title: 'Affario future active offer',
      startDate: new Date('2031-01-01'),
      endDate: new Date('2031-12-31'),
      status: 'active',
    },
    {
      id: '00000000-0000-4000-8009-000000000007',
      storeId: seededStore.id,
      branchId: '00000000-0000-4000-8008-000000000001',
      title: 'Affario expired offer',
      startDate: new Date('2025-01-01'),
      endDate: new Date('2025-12-31'),
      status: 'active',
    },
    {
      id: '00000000-0000-4000-8009-000000000008',
      storeId: seededStore.id,
      branchId: '00000000-0000-4000-8008-000000000001',
      title: 'Affario paused offer',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2030-12-31'),
      status: 'paused',
    },
    {
      id: '00000000-0000-4000-8009-000000000009',
      storeId: seededStore.id,
      branchId: '00000000-0000-4000-8008-000000000003',
      title: 'Affario inactive branch offer',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2030-12-31'),
      status: 'active',
    },
    {
      id: '00000000-0000-4000-8009-000000000010',
      storeId: inactiveStore.id,
      branchId: null,
      title: 'Affario inactive store offer',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2030-12-31'),
      status: 'active',
    },
  ] as const;

  for (const fixture of publicFixtureDeals) {
    await prisma.deal.upsert({
      where: { id: fixture.id },
      update: {
        storeId: fixture.storeId,
        branchId: fixture.branchId,
        scope: fixture.branchId ? 'branch' : 'store',
        createdByMerchantUserId: fixture.storeId === seededStore.id ? merchantOwner.id : null,
        title: fixture.title,
        description: 'Affario public visibility fixture',
        categoryId: '00000000-0000-4000-8002-000000000001',
        discountType: 'percentage',
        discountValue: 10,
        displayDiscountLabel: '10%',
        startDate: fixture.startDate,
        endDate: fixture.endDate,
        status: fixture.status,
      },
      create: {
        id: fixture.id,
        storeId: fixture.storeId,
        branchId: fixture.branchId,
        scope: fixture.branchId ? 'branch' : 'store',
        createdByMerchantUserId: fixture.storeId === seededStore.id ? merchantOwner.id : null,
        title: fixture.title,
        description: 'Affario public visibility fixture',
        categoryId: '00000000-0000-4000-8002-000000000001',
        discountType: 'percentage',
        discountValue: 10,
        displayDiscountLabel: '10%',
        startDate: fixture.startDate,
        endDate: fixture.endDate,
        status: fixture.status,
      },
    });
  }

  const pilotAreas = [
    ['00000000-0000-4000-8004-000000000003', 'بن عاشور', 30],
    ['00000000-0000-4000-8004-000000000004', 'زاوية الدهماني', 40],
    ['00000000-0000-4000-8004-000000000005', 'النوفليين', 50],
    ['00000000-0000-4000-8004-000000000006', 'الظهرة', 60],
    ['00000000-0000-4000-8004-000000000007', 'سوق الجمعة', 70],
    ['00000000-0000-4000-8004-000000000008', 'تاجوراء', 80],
    ['00000000-0000-4000-8004-000000000009', 'عين زارة', 90],
    ['00000000-0000-4000-8004-000000000010', 'صلاح الدين', 100],
    ['00000000-0000-4000-8004-000000000011', 'الهضبة', 110],
    ['00000000-0000-4000-8004-000000000012', 'أبوسليم', 120],
    ['00000000-0000-4000-8004-000000000013', 'السراج', 130],
    ['00000000-0000-4000-8004-000000000014', 'غوط الشعال', 140],
    ['00000000-0000-4000-8004-000000000015', 'جنزور', 150],
    ['00000000-0000-4000-8004-000000000016', 'طريق المطار', 160],
  ] as const;

  for (const [id, nameAr, sortOrder] of pilotAreas) {
    await prisma.area.upsert({
      where: { id },
      update: {
        cityId: '00000000-0000-4000-8003-000000000001',
        nameAr,
        sortOrder,
        status: 'active',
      },
      create: {
        id,
        cityId: '00000000-0000-4000-8003-000000000001',
        nameAr,
        sortOrder,
        status: 'active',
      },
    });
  }

  const pilotStores = [
    ['00000000-0000-4000-8014-000000000001', 'كافيه لمة', 'pilot-cafe-lamma', '00000000-0000-4000-8002-000000000001', '00000000-0000-4000-8004-000000000003', 'بن عاشور', 'كافيه تجريبي للقهوة واللاتيه والعصير', true],
    ['00000000-0000-4000-8014-000000000002', 'قهوة شارع', 'pilot-street-coffee', '00000000-0000-4000-8002-000000000001', '00000000-0000-4000-8004-000000000001', 'حي الأندلس', 'قهوة مختصة ودونات وافل للتجربة', true],
    ['00000000-0000-4000-8014-000000000003', 'مطعم لقمة', 'pilot-luqma-restaurant', '00000000-0000-4000-8002-000000000001', '00000000-0000-4000-8004-000000000002', 'قرقارش', 'مطعم تجريبي للبرجر والبيتزا', true],
    ['00000000-0000-4000-8014-000000000004', 'بيت البرجر', 'pilot-burger-house', '00000000-0000-4000-8002-000000000001', '00000000-0000-4000-8004-000000000007', 'سوق الجمعة', 'وجبات برجر وبطاطا وعصير', false],
    ['00000000-0000-4000-8014-000000000005', 'ماركت العائلة', 'pilot-family-market', '00000000-0000-4000-8002-000000000002', '00000000-0000-4000-8004-000000000008', 'تاجوراء', 'مواد غذائية وتنظيف للتسوق اليومي', true],
    ['00000000-0000-4000-8014-000000000006', 'سوبر الخير', 'pilot-good-market', '00000000-0000-4000-8002-000000000002', '00000000-0000-4000-8004-000000000009', 'عين زارة', 'سوبر ماركت تجريبي للعروض اليومية', false],
    ['00000000-0000-4000-8014-000000000007', 'صيدلية الشفاء', 'pilot-shifa-pharmacy', '00000000-0000-4000-8002-000000000002', '00000000-0000-4000-8004-000000000004', 'زاوية الدهماني', 'صيدلية ومنتجات صحة وعناية', true],
    ['00000000-0000-4000-8014-000000000008', 'صيدلية المدينة', 'pilot-city-pharmacy', '00000000-0000-4000-8002-000000000002', '00000000-0000-4000-8004-000000000005', 'النوفليين', 'أدوية ومنتجات صحية تجريبية', false],
    ['00000000-0000-4000-8014-000000000009', 'لمسة جمال', 'pilot-beauty-touch', '00000000-0000-4000-8002-000000000003', '00000000-0000-4000-8004-000000000006', 'الظهرة', 'جمال وعناية ومكياج للتجربة', true],
    ['00000000-0000-4000-8014-000000000010', 'مخبز روز', 'pilot-rose-bakery', '00000000-0000-4000-8002-000000000001', '00000000-0000-4000-8004-000000000010', 'صلاح الدين', 'مخبز وحلويات وكريب', false],
    ['00000000-0000-4000-8014-000000000011', 'حلويات دار السكر', 'pilot-sugar-house', '00000000-0000-4000-8002-000000000001', '00000000-0000-4000-8004-000000000011', 'الهضبة', 'حلويات ووافل ودونات', false],
    ['00000000-0000-4000-8014-000000000012', 'ستايل هاوس', 'pilot-style-house', '00000000-0000-4000-8002-000000000002', '00000000-0000-4000-8004-000000000012', 'أبوسليم', 'ملابس وأحذية وأناقة', true],
    ['00000000-0000-4000-8014-000000000013', 'أناقة بلس', 'pilot-elegance-plus', '00000000-0000-4000-8002-000000000002', '00000000-0000-4000-8004-000000000013', 'السراج', 'أزياء وحقائب وأحذية', false],
    ['00000000-0000-4000-8014-000000000014', 'موبايل بلس', 'pilot-mobile-plus', '00000000-0000-4000-8002-000000000002', '00000000-0000-4000-8004-000000000014', 'غوط الشعال', 'موبايل وإكسسوارات وصيانة', true],
    ['00000000-0000-4000-8014-000000000015', 'تكنو زون', 'pilot-techno-zone', '00000000-0000-4000-8002-000000000002', '00000000-0000-4000-8004-000000000015', 'جنزور', 'إلكترونيات ولابتوب وسماعات', true],
    ['00000000-0000-4000-8014-000000000016', 'بيتك للأجهزة', 'pilot-home-appliances', '00000000-0000-4000-8002-000000000002', '00000000-0000-4000-8004-000000000016', 'طريق المطار', 'أجهزة منزلية وغسالة وثلاجة', true],
    ['00000000-0000-4000-8014-000000000017', 'ديكور بلس', 'pilot-decor-plus', '00000000-0000-4000-8002-000000000002', '00000000-0000-4000-8004-000000000003', 'بن عاشور', 'أثاث وديكور للبيت', false],
    ['00000000-0000-4000-8014-000000000018', 'كار كير', 'pilot-car-care', '00000000-0000-4000-8002-000000000004', '00000000-0000-4000-8004-000000000002', 'قرقارش', 'زيوت سيارات وغسيل وإطارات', false],
    ['00000000-0000-4000-8014-000000000019', 'نادي باور', 'pilot-power-gym', '00000000-0000-4000-8002-000000000004', '00000000-0000-4000-8004-000000000007', 'سوق الجمعة', 'اشتراك جيم ورياضة ولياقة', true],
    ['00000000-0000-4000-8014-000000000020', 'أكاديمية مهارة', 'pilot-skill-academy', '00000000-0000-4000-8002-000000000004', '00000000-0000-4000-8004-000000000004', 'زاوية الدهماني', 'تعليم ودورات مهارية', false],
  ] as const;

  for (const [index, store] of pilotStores.entries()) {
    const [id, nameAr, normalizedName, categoryId, areaId, areaName, description, isFeatured] = store;
    await prisma.store.upsert({
      where: { id },
      update: {
        nameAr,
        normalizedName,
        categoryId,
        description,
        cityId: '00000000-0000-4000-8003-000000000001',
        areaId,
        address: `${areaName}، طرابلس`,
        phone: `09155${String(index + 1).padStart(5, '0')}`,
        whatsapp: `09155${String(index + 1).padStart(5, '0')}`,
        status: 'active',
        isFeatured,
      },
      create: {
        id,
        nameAr,
        normalizedName,
        categoryId,
        description,
        cityId: '00000000-0000-4000-8003-000000000001',
        areaId,
        address: `${areaName}، طرابلس`,
        phone: `09155${String(index + 1).padStart(5, '0')}`,
        whatsapp: `09155${String(index + 1).padStart(5, '0')}`,
        status: 'active',
        isFeatured,
      },
    });

    await prisma.branch.upsert({
      where: { id: `00000000-0000-4000-8015-${String(index + 1).padStart(12, '0')}` },
      update: {
        storeId: id,
        name: `${nameAr} - الفرع الرئيسي`,
        cityId: '00000000-0000-4000-8003-000000000001',
        areaId,
        address: `${areaName}، طرابلس`,
        phone: `09155${String(index + 1).padStart(5, '0')}`,
        whatsapp: `09155${String(index + 1).padStart(5, '0')}`,
        status: 'active',
      },
      create: {
        id: `00000000-0000-4000-8015-${String(index + 1).padStart(12, '0')}`,
        storeId: id,
        name: `${nameAr} - الفرع الرئيسي`,
        cityId: '00000000-0000-4000-8003-000000000001',
        areaId,
        address: `${areaName}، طرابلس`,
        phone: `09155${String(index + 1).padStart(5, '0')}`,
        whatsapp: `09155${String(index + 1).padStart(5, '0')}`,
        status: 'active',
      },
    });
  }

  const dayMs = 24 * 60 * 60 * 1000;
  const today = new Date();
  const todayDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  const startsYesterday = new Date(todayDate.getTime() - dayMs);
  const endOffsets = [0, 1, 3, 7, 14, 30, 45, 60] as const;
  const discounts = [5, 10, 15, 20, 25, 30, 40, 50] as const;

  const pilotOfferTitles = [
    'خصم 20% على القهوة المختصة',
    'عرض لاتيه وكرواسون',
    'عصير طبيعي مع وافل',
    'خصم 15% على وجبات البرجر',
    'بيتزا عائلية بسعر خاص',
    'خصم 10% على مواد التنظيف',
    'سلة التسوق اليومي',
    'خصم على منتجات الصيدلية',
    'عناية صحية موسمية',
    'خصم 25% على منتجات العناية',
    'عرض كريب وحلويات',
    'دونات ووافل بسعر خاص',
    'خصم 30% على الأحذية',
    'ملابس مختارة بخصم خاص',
    'خصم 20% على إكسسوارات الموبايل',
    'خصم 15% على اللابتوبات المختارة',
    'خصم 40% على الأجهزة المنزلية',
    'عرض غسالة وثلاجة',
    'خصم على ديكور البيت',
    'خصم 10% على زيوت السيارات',
    'غسيل سيارات بسعر خاص',
    'خصم 50% على اشتراك الجيم',
    'دورة مهارة بسعر تجريبي',
    'قهوة ودونات نهاية الأسبوع',
    'برجر وعصير بسعر خاص',
    'تخفيضات موبايل وكمبيوتر',
    'إلكترونيات وسماعات مختارة',
    'مكياج وعطور بخصم خاص',
    'ملابس وأحذية موسمية',
    'مواد غذائية للعائلة',
    'صيدلية المدينة عروض صحية',
    'بيتزا وبرجر للأصدقاء',
    'لاتيه وكريب صباحي',
    'عروض أجهزة منزلية',
    'ديكور بلس للبيت',
    'زيوت سيارات وفلاتر',
    'اشتراك جيم شهري',
    'تعليم ودورات نهاية الأسبوع',
    'قهوة شارع عرض خاص',
    'حلويات دار السكر',
  ] as const;

  for (const [index, title] of pilotOfferTitles.entries()) {
    const store = pilotStores[index % pilotStores.length];
    const storeId = store[0];
    const categoryId = store[3];
    const areaId = store[4];
    const areaName = store[5];
    const discount = discounts[index % discounts.length];
    const endDate = new Date(todayDate.getTime() + endOffsets[index % endOffsets.length] * dayMs);
    const dealId = `00000000-0000-4000-8016-${String(index + 1).padStart(12, '0')}`;
    const branchId = `00000000-0000-4000-8015-${String((index % pilotStores.length) + 1).padStart(12, '0')}`;

    await prisma.deal.upsert({
      where: { id: dealId },
      update: {
        storeId,
        branchId,
        scope: 'branch',
        title,
        description: `${title} في ${areaName}. بيانات تجريبية لاختبار البحث والفلاتر في Affario.`,
        categoryId,
        areaId,
        discountType: 'percentage',
        discountValue: discount,
        displayDiscountLabel: `${discount}%`,
        startDate: startsYesterday,
        endDate,
        terms: 'العرض تجريبي ومخصص لاختبار التطبيق محلياً.',
        availabilityNote: 'يرجى التأكد من توفر العرض قبل الزيارة.',
        status: 'active',
        isFeatured: index % 5 === 0,
        viewsCount: 50 + index * 7,
        shareCount: 3 + index,
        saveCount: 5 + index * 2,
      },
      create: {
        id: dealId,
        storeId,
        branchId,
        scope: 'branch',
        title,
        description: `${title} في ${areaName}. بيانات تجريبية لاختبار البحث والفلاتر في Affario.`,
        categoryId,
        areaId,
        discountType: 'percentage',
        discountValue: discount,
        displayDiscountLabel: `${discount}%`,
        startDate: startsYesterday,
        endDate,
        terms: 'العرض تجريبي ومخصص لاختبار التطبيق محلياً.',
        availabilityNote: 'يرجى التأكد من توفر العرض قبل الزيارة.',
        status: 'active',
        isFeatured: index % 5 === 0,
        viewsCount: 50 + index * 7,
        shareCount: 3 + index,
        saveCount: 5 + index * 2,
      },
    });
  }

  const pilotCategoryIds = {
    cafes: '00000000-0000-4000-8002-000000000001',
    dailyShopping: '00000000-0000-4000-8002-000000000002',
    beautyCare: '00000000-0000-4000-8002-000000000003',
    services: '00000000-0000-4000-8002-000000000004',
    restaurants: '00000000-0000-4000-8002-000000000005',
    healthPharmacy: '00000000-0000-4000-8002-000000000006',
    bakerySweets: '00000000-0000-4000-8002-000000000007',
    fashion: '00000000-0000-4000-8002-000000000008',
    electronics: '00000000-0000-4000-8002-000000000009',
    mobileComputer: '00000000-0000-4000-8002-000000000010',
    homeAppliances: '00000000-0000-4000-8002-000000000011',
    home: '00000000-0000-4000-8002-000000000012',
    cars: '00000000-0000-4000-8002-000000000013',
    fitness: '00000000-0000-4000-8002-000000000014',
    entertainment: '00000000-0000-4000-8002-000000000015',
    education: '00000000-0000-4000-8002-000000000016',
    pets: '00000000-0000-4000-8002-000000000017',
  } as const;

  const correctedPilotAreas = [
    ['00000000-0000-4000-8004-000000000003', 'بن عاشور', 30],
    ['00000000-0000-4000-8004-000000000004', 'زاوية الدهماني', 40],
    ['00000000-0000-4000-8004-000000000005', 'النوفليين', 50],
    ['00000000-0000-4000-8004-000000000006', 'الظهرة', 60],
    ['00000000-0000-4000-8004-000000000007', 'سوق الجمعة', 70],
    ['00000000-0000-4000-8004-000000000008', 'تاجوراء', 80],
    ['00000000-0000-4000-8004-000000000009', 'عين زارة', 90],
    ['00000000-0000-4000-8004-000000000010', 'صلاح الدين', 100],
    ['00000000-0000-4000-8004-000000000011', 'الهضبة', 110],
    ['00000000-0000-4000-8004-000000000012', 'أبوسليم', 120],
    ['00000000-0000-4000-8004-000000000013', 'السراج', 130],
    ['00000000-0000-4000-8004-000000000014', 'غوط الشعال', 140],
    ['00000000-0000-4000-8004-000000000015', 'جنزور', 150],
    ['00000000-0000-4000-8004-000000000016', 'طريق المطار', 160],
  ] as const;

  for (const [id, nameAr, sortOrder] of correctedPilotAreas) {
    await prisma.area.upsert({
      where: { id },
      update: {
        cityId: '00000000-0000-4000-8003-000000000001',
        nameAr,
        sortOrder,
        status: 'active',
      },
      create: {
        id,
        cityId: '00000000-0000-4000-8003-000000000001',
        nameAr,
        sortOrder,
        status: 'active',
      },
    });
  }

  const correctedPilotStores = [
    ['00000000-0000-4000-8014-000000000001', 'كافيه لمة', 'pilot-cafe-lamma', pilotCategoryIds.cafes, '00000000-0000-4000-8004-000000000003', 'بن عاشور', 'كافيه تجريبي للقهوة واللاتيه والعصير', true],
    ['00000000-0000-4000-8014-000000000002', 'قهوة شارع', 'pilot-street-coffee', pilotCategoryIds.cafes, '00000000-0000-4000-8004-000000000001', 'حي الأندلس', 'قهوة مختصة ودونات ووافل للتجربة', true],
    ['00000000-0000-4000-8014-000000000003', 'مطعم لقمة', 'pilot-luqma-restaurant', pilotCategoryIds.restaurants, '00000000-0000-4000-8004-000000000002', 'قرقارش', 'مطعم تجريبي للبرجر والبيتزا', true],
    ['00000000-0000-4000-8014-000000000004', 'بيت البرجر', 'pilot-burger-house', pilotCategoryIds.restaurants, '00000000-0000-4000-8004-000000000007', 'سوق الجمعة', 'وجبات برجر وبطاطا وعصير', false],
    ['00000000-0000-4000-8014-000000000005', 'ماركت العائلة', 'pilot-family-market', pilotCategoryIds.dailyShopping, '00000000-0000-4000-8004-000000000008', 'تاجوراء', 'مواد غذائية وتنظيف للتسوق اليومي', true],
    ['00000000-0000-4000-8014-000000000006', 'سوبر الخير', 'pilot-good-market', pilotCategoryIds.dailyShopping, '00000000-0000-4000-8004-000000000009', 'عين زارة', 'سوبر ماركت تجريبي للعروض اليومية', false],
    ['00000000-0000-4000-8014-000000000007', 'صيدلية الشفاء', 'pilot-shifa-pharmacy', pilotCategoryIds.healthPharmacy, '00000000-0000-4000-8004-000000000004', 'زاوية الدهماني', 'صيدلية ومنتجات صحة وعناية', true],
    ['00000000-0000-4000-8014-000000000008', 'صيدلية المدينة', 'pilot-city-pharmacy', pilotCategoryIds.healthPharmacy, '00000000-0000-4000-8004-000000000005', 'النوفليين', 'أدوية ومنتجات صحية تجريبية', false],
    ['00000000-0000-4000-8014-000000000009', 'لمسة جمال', 'pilot-beauty-touch', pilotCategoryIds.beautyCare, '00000000-0000-4000-8004-000000000006', 'الظهرة', 'جمال وعناية ومكياج للتجربة', true],
    ['00000000-0000-4000-8014-000000000010', 'مخبز روز', 'pilot-rose-bakery', pilotCategoryIds.bakerySweets, '00000000-0000-4000-8004-000000000010', 'صلاح الدين', 'مخبز وحلويات وكريب', false],
    ['00000000-0000-4000-8014-000000000011', 'حلويات دار السكر', 'pilot-sugar-house', pilotCategoryIds.bakerySweets, '00000000-0000-4000-8004-000000000011', 'الهضبة', 'حلويات ووافل ودونات', false],
    ['00000000-0000-4000-8014-000000000012', 'ستايل هاوس', 'pilot-style-house', pilotCategoryIds.fashion, '00000000-0000-4000-8004-000000000012', 'أبوسليم', 'ملابس وأحذية وأناقة', true],
    ['00000000-0000-4000-8014-000000000013', 'أناقة بلس', 'pilot-elegance-plus', pilotCategoryIds.fashion, '00000000-0000-4000-8004-000000000013', 'السراج', 'أزياء وحقائب وأحذية', false],
    ['00000000-0000-4000-8014-000000000014', 'موبايل بلس', 'pilot-mobile-plus', pilotCategoryIds.mobileComputer, '00000000-0000-4000-8004-000000000014', 'غوط الشعال', 'موبايل وإكسسوارات وصيانة', true],
    ['00000000-0000-4000-8014-000000000015', 'تكنو زون', 'pilot-techno-zone', pilotCategoryIds.electronics, '00000000-0000-4000-8004-000000000015', 'جنزور', 'إلكترونيات وسماعات وشاشات', true],
    ['00000000-0000-4000-8014-000000000016', 'بيتك للأجهزة', 'pilot-home-appliances', pilotCategoryIds.homeAppliances, '00000000-0000-4000-8004-000000000016', 'طريق المطار', 'أجهزة منزلية وغسالة وثلاجة', true],
    ['00000000-0000-4000-8014-000000000017', 'ديكور بلس', 'pilot-decor-plus', pilotCategoryIds.home, '00000000-0000-4000-8004-000000000003', 'بن عاشور', 'أثاث وديكور للبيت', false],
    ['00000000-0000-4000-8014-000000000018', 'كار كير', 'pilot-car-care', pilotCategoryIds.cars, '00000000-0000-4000-8004-000000000002', 'قرقارش', 'زيوت سيارات وغسيل وإطارات', false],
    ['00000000-0000-4000-8014-000000000019', 'نادي باور', 'pilot-power-gym', pilotCategoryIds.fitness, '00000000-0000-4000-8004-000000000007', 'سوق الجمعة', 'اشتراك جيم ورياضة ولياقة', true],
    ['00000000-0000-4000-8014-000000000020', 'أكاديمية مهارة', 'pilot-skill-academy', pilotCategoryIds.education, '00000000-0000-4000-8004-000000000004', 'زاوية الدهماني', 'تعليم ودورات مهارية', false],
    ['00000000-0000-4000-8014-000000000021', 'خدمات بلس', 'pilot-services-plus', pilotCategoryIds.services, '00000000-0000-4000-8004-000000000005', 'النوفليين', 'خدمات محلية وصيانة خفيفة', false],
    ['00000000-0000-4000-8014-000000000022', 'بيت الحيوانات', 'pilot-pet-house', pilotCategoryIds.pets, '00000000-0000-4000-8004-000000000006', 'الظهرة', 'مستلزمات حيوانات أليفة', false],
  ] as const;

  for (const [index, store] of correctedPilotStores.entries()) {
    const [id, nameAr, normalizedName, categoryId, areaId, areaName, description, isFeatured] = store;
    await prisma.store.upsert({
      where: { id },
      update: {
        nameAr,
        normalizedName,
        categoryId,
        description,
        cityId: '00000000-0000-4000-8003-000000000001',
        areaId,
        address: `${areaName}، طرابلس`,
        phone: `09155${String(index + 1).padStart(5, '0')}`,
        whatsapp: `09155${String(index + 1).padStart(5, '0')}`,
        status: 'active',
        isFeatured,
      },
      create: {
        id,
        nameAr,
        normalizedName,
        categoryId,
        description,
        cityId: '00000000-0000-4000-8003-000000000001',
        areaId,
        address: `${areaName}، طرابلس`,
        phone: `09155${String(index + 1).padStart(5, '0')}`,
        whatsapp: `09155${String(index + 1).padStart(5, '0')}`,
        status: 'active',
        isFeatured,
      },
    });

    await prisma.branch.upsert({
      where: { id: `00000000-0000-4000-8015-${String(index + 1).padStart(12, '0')}` },
      update: {
        storeId: id,
        name: `${nameAr} - الفرع الرئيسي`,
        cityId: '00000000-0000-4000-8003-000000000001',
        areaId,
        address: `${areaName}، طرابلس`,
        phone: `09155${String(index + 1).padStart(5, '0')}`,
        whatsapp: `09155${String(index + 1).padStart(5, '0')}`,
        status: 'active',
      },
      create: {
        id: `00000000-0000-4000-8015-${String(index + 1).padStart(12, '0')}`,
        storeId: id,
        name: `${nameAr} - الفرع الرئيسي`,
        cityId: '00000000-0000-4000-8003-000000000001',
        areaId,
        address: `${areaName}، طرابلس`,
        phone: `09155${String(index + 1).padStart(5, '0')}`,
        whatsapp: `09155${String(index + 1).padStart(5, '0')}`,
        status: 'active',
      },
    });
  }

  const correctedPilotOffers = [
    ['خصم 20% على القهوة المختصة', 0],
    ['عرض لاتيه وكرواسون', 1],
    ['عصير طبيعي مع وافل', 0],
    ['خصم 15% على وجبات البرجر', 3],
    ['بيتزا عائلية بسعر خاص', 2],
    ['خصم 10% على مواد التنظيف', 4],
    ['سلة التسوق اليومي', 5],
    ['خصم على منتجات الصيدلية', 6],
    ['عناية صحية موسمية', 7],
    ['خصم 25% على منتجات العناية', 8],
    ['عرض كريب وحلويات', 9],
    ['دونات ووافل بسعر خاص', 10],
    ['خصم 30% على الأحذية', 11],
    ['ملابس مختارة بخصم خاص', 12],
    ['خصم 20% على إكسسوارات الموبايل', 13],
    ['خصم 15% على السماعات المختارة', 14],
    ['خصم 40% على الأجهزة المنزلية', 15],
    ['عرض غسالة وثلاجة', 15],
    ['خصم على ديكور البيت', 16],
    ['خصم 10% على زيوت السيارات', 17],
    ['غسيل سيارات بسعر خاص', 17],
    ['خصم 50% على اشتراك الجيم', 18],
    ['دورة مهارة بسعر تجريبي', 19],
    ['قهوة ودونات نهاية الأسبوع', 1],
    ['برجر وعصير بسعر خاص', 3],
    ['تخفيضات موبايل وكمبيوتر', 13],
    ['إلكترونيات وسماعات مختارة', 14],
    ['مكياج وعطور بخصم خاص', 8],
    ['ملابس وأحذية موسمية', 12],
    ['مواد غذائية للعائلة', 4],
    ['صيدلية المدينة عروض صحية', 7],
    ['بيتزا وبرجر للأصدقاء', 2],
    ['لاتيه وكريب صباحي', 0],
    ['عروض أجهزة منزلية', 15],
    ['ديكور بلس للبيت', 16],
    ['زيوت سيارات وفلاتر', 17],
    ['اشتراك جيم شهري', 18],
    ['تعليم ودورات نهاية الأسبوع', 19],
    ['قهوة شارع عرض خاص', 1],
    ['حلويات دار السكر', 10],
    ['خدمات منزلية خفيفة', 20],
    ['مستلزمات قطط وكلاب', 21],
  ] as const;

  for (const [index, offer] of correctedPilotOffers.entries()) {
    const [title, storeIndex] = offer;
    const store = correctedPilotStores[storeIndex];
    const storeId = store[0];
    const categoryId = store[3];
    const areaId = store[4];
    const areaName = store[5];
    const discount = discounts[index % discounts.length];
    const endDate = new Date(todayDate.getTime() + endOffsets[index % endOffsets.length] * dayMs);
    const dealId = `00000000-0000-4000-8016-${String(index + 1).padStart(12, '0')}`;
    const branchId = `00000000-0000-4000-8015-${String(storeIndex + 1).padStart(12, '0')}`;

    await prisma.deal.upsert({
      where: { id: dealId },
      update: {
        storeId,
        branchId,
        scope: 'branch',
        title,
        description: `${title} في ${areaName}. بيانات تجريبية لاختبار البحث والفلاتر في Affario.`,
        categoryId,
        areaId,
        discountType: 'percentage',
        discountValue: discount,
        displayDiscountLabel: `${discount}%`,
        startDate: startsYesterday,
        endDate,
        terms: 'العرض تجريبي ومخصص لاختبار التطبيق محلياً.',
        availabilityNote: 'يرجى التأكد من توفر العرض قبل الزيارة.',
        status: 'active',
        isFeatured: index % 5 === 0,
        viewsCount: 50 + index * 7,
        shareCount: 3 + index,
        saveCount: 5 + index * 2,
      },
      create: {
        id: dealId,
        storeId,
        branchId,
        scope: 'branch',
        title,
        description: `${title} في ${areaName}. بيانات تجريبية لاختبار البحث والفلاتر في Affario.`,
        categoryId,
        areaId,
        discountType: 'percentage',
        discountValue: discount,
        displayDiscountLabel: `${discount}%`,
        startDate: startsYesterday,
        endDate,
        terms: 'العرض تجريبي ومخصص لاختبار التطبيق محلياً.',
        availabilityNote: 'يرجى التأكد من توفر العرض قبل الزيارة.',
        status: 'active',
        isFeatured: index % 5 === 0,
        viewsCount: 50 + index * 7,
        shareCount: 3 + index,
        saveCount: 5 + index * 2,
      },
    });
  }
}

main().finally(async () => {
  await prisma.$disconnect();
});
