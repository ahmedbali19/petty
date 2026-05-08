import { PrismaClient, UserRole, ServiceType, ServiceUnit, PetSpecies, VerificationStatus, HomeType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Pet\'ty database...');

  // Admin user
  const admin = await prisma.user.upsert({
    where: { phone: '+21600000001' },
    update: {},
    create: {
      phone: '+21600000001',
      fullName: 'Admin Pet\'ty',
      email: 'admin@petty.tn',
      role: UserRole.ADMIN,
      isVerified: true,
      isActive: true,
    },
  });
  console.log('✓ Admin user created:', admin.id);

  // Sample sitter users
  const sitters = await Promise.all([
    prisma.user.upsert({
      where: { phone: '+21621000001' },
      update: {},
      create: {
        phone: '+21621000001', fullName: 'Yasmine Ben Salah', email: 'yasmine@example.com',
        role: UserRole.SITTER, isVerified: true, isActive: true,
      },
    }),
    prisma.user.upsert({
      where: { phone: '+21621000002' },
      update: {},
      create: {
        phone: '+21621000002', fullName: 'Khaled Trabelsi', email: 'khaled@example.com',
        role: UserRole.SITTER, isVerified: true, isActive: true,
      },
    }),
    prisma.user.upsert({
      where: { phone: '+21621000003' },
      update: {},
      create: {
        phone: '+21621000003', fullName: 'Amira Chaari', email: 'amira@example.com',
        role: UserRole.BOTH, isVerified: true, isActive: true,
      },
    }),
  ]);

  // Sample owner
  const owner = await prisma.user.upsert({
    where: { phone: '+21625000001' },
    update: {},
    create: {
      phone: '+21625000001', fullName: 'Sana Bouaziz', email: 'sana@example.com',
      role: UserRole.OWNER, isVerified: false, isActive: true,
    },
  });

  // Create sitter profiles
  for (const [i, sitter] of sitters.entries()) {
    const cities = ['Tunis', 'Ariana', 'Tunis'];
    const districts = ['Les Berges du Lac', 'Menzah', 'La Marsa'];

    const profile = await prisma.sitterProfile.upsert({
      where: { userId: sitter.id },
      update: {},
      create: {
        userId: sitter.id,
        bioFr: `Passionné(e) des animaux depuis toujours, je prends soin de votre compagnon comme s'il était le mien. ${i === 0 ? 'Étudiante en médecine vétérinaire, j\'ai une expérience solide avec les chiens et les chats.' : i === 1 ? 'Travaillant depuis la maison, je peux m\'occuper de votre animal toute la journée.' : 'J\'ai deux chats adorables et beaucoup d\'espace pour accueillir votre animal.'}`,
        yearsExperience: [3, 5, 2][i],
        hasOwnPets: [false, true, true][i],
        homeType: [HomeType.APARTMENT, HomeType.HOUSE, HomeType.APARTMENT][i],
        hasEnclosedGarden: [false, true, false][i],
        maxPetsSimultaneous: [2, 3, 2][i],
        district: districts[i],
        city: cities[i],
        latitude: [36.8065, 36.8190, 36.8878][i],
        longitude: [10.1815, 10.1658, 10.3250][i],
        verificationStatus: VerificationStatus.VERIFIED,
        avgRating: [4.8, 4.6, 4.9][i],
        totalReviews: [12, 8, 15][i],
        responseRate: [95, 88, 98][i],
        responseTimeHours: [1.5, 3, 0.5][i],
        instantBookEnabled: [false, true, false][i],
        isActive: true,
      },
    });

    // Add services
    const serviceConfigs = [
      [
        { serviceType: ServiceType.BOARDING, pricePerUnit: 45, unit: ServiceUnit.NIGHT, additionalPetPrice: 15 },
        { serviceType: ServiceType.HOME_VISIT, pricePerUnit: 20, unit: ServiceUnit.VISIT, additionalPetPrice: 5 },
      ],
      [
        { serviceType: ServiceType.BOARDING, pricePerUnit: 50, unit: ServiceUnit.NIGHT, additionalPetPrice: 20 },
        { serviceType: ServiceType.DOG_WALKING, pricePerUnit: 25, unit: ServiceUnit.WALK, additionalPetPrice: 10 },
        { serviceType: ServiceType.DAYCARE, pricePerUnit: 35, unit: ServiceUnit.DAY, additionalPetPrice: 15 },
      ],
      [
        { serviceType: ServiceType.BOARDING, pricePerUnit: 40, unit: ServiceUnit.NIGHT, additionalPetPrice: 15 },
        { serviceType: ServiceType.OVERNIGHT, pricePerUnit: 60, unit: ServiceUnit.NIGHT, additionalPetPrice: 20 },
      ],
    ];

    for (const svc of serviceConfigs[i]) {
      await prisma.sitterService.upsert({
        where: { sitterId_serviceType: { sitterId: profile.id, serviceType: svc.serviceType } },
        update: {},
        create: { sitterId: profile.id, ...svc, isActive: true },
      });
    }
  }

  // Sample pet for owner
  await prisma.pet.upsert({
    where: { id: 'seed-pet-001' },
    update: {},
    create: {
      id: 'seed-pet-001',
      ownerId: owner.id, name: 'Caramel', species: PetSpecies.DOG,
      breed: 'Golden Retriever', ageYears: 3, weightKg: 28,
      isVaccinated: true, isNeutered: false,
      behaviorNotes: 'Très gentil, joue bien avec les enfants',
      feedingSchedule: '2x par jour, 300g matin et soir',
      isActive: true,
    },
  });

  console.log('✅ Seed complete! Users, sitters, services, and pets created.');
  console.log('\n📱 Test accounts:');
  console.log('  Admin: +21600000001');
  console.log('  Sitters: +21621000001, +21621000002, +21621000003');
  console.log('  Owner: +21625000001');
}

main().catch(console.error).finally(() => prisma.$disconnect());
