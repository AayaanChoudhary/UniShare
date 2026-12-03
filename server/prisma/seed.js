import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/config/db.js";
import { ensureBootstrapAdmin } from "../src/utils/bootstrapAdmin.js";

const DEMO_STUDENT_PASSWORD = process.env.SEED_STUDENT_PASSWORD || "Student@123";

const STUDENTS = [
    {
        fullName: "Priya Sharma",
        email: "priya.sharma@sgtuniversity.org",
        phone: "9811001101",
        department: "Faculty of Engineering & Technology",
        academicYear: "3rd Year",
        studentId: "SGT20230101",
        bio: "B.Tech CSE student. Happy to share electronics, calculators, and lab essentials.",
        avgRating: 4.9,
        completedCount: 14,
        onTimeReturnRate: 100.0,
    },
    {
        fullName: "Rohan Malhotra",
        email: "rohan.malhotra@sgtuniversity.org",
        phone: "9811001102",
        department: "Faculty of Engineering & Technology",
        academicYear: "3rd Year",
        studentId: "SGT20230142",
        bio: "Audio gear & coding club lead at Block C Hostel.",
        avgRating: 4.8,
        completedCount: 24,
        onTimeReturnRate: 98.0,
    },
    {
        fullName: "Riya Verma",
        email: "riya.verma@sgtuniversity.org",
        phone: "9811001103",
        department: "Faculty of Engineering & Technology",
        academicYear: "4th Year",
        studentId: "SGT20220088",
        bio: "Final year CSE. Lending exam calculators and textbooks.",
        avgRating: 4.7,
        completedCount: 31,
        onTimeReturnRate: 100.0,
    },
    {
        fullName: "Aarav Sharma",
        email: "aarav.sharma@sgtuniversity.org",
        phone: "9811001104",
        department: "Faculty of Engineering & Technology",
        academicYear: "3rd Year",
        studentId: "SGT20230219",
        bio: "Photography club coordinator. DSLR & tripod available for campus events.",
        avgRating: 4.9,
        completedCount: 14,
        onTimeReturnRate: 100.0,
    },
    {
        fullName: "Kabir Mehta",
        email: "kabir.mehta@sgtuniversity.org",
        phone: "9811001105",
        department: "Faculty of Dental Sciences",
        academicYear: "2nd Year",
        studentId: "SGT20240055",
        bio: "Medical Block C. Sharing lab coats and practical kits.",
        avgRating: 4.8,
        completedCount: 19,
        onTimeReturnRate: 97.5,
    },
];

const ITEMS = [
    {
        ownerEmail: "rohan.malhotra@sgtuniversity.org",
        title: "Sony WH-1000XM4 Headphones",
        description: "Noise-cancelling wireless headphones, 30-hour battery. Comes with carrying case and USB-C cable.",
        category: "Electronics",
        condition: "Like new",
        images: [],
        pricingType: "DAILY",
        price: 50,
        securityDeposit: 500,
        pickupLocation: "Block C Hostel, ground floor",
    },
    {
        ownerEmail: "riya.verma@sgtuniversity.org",
        title: "Casio fx-991EX ClassWiz Calculator",
        description: "Natural textbook display with 552 scientific functions. Solar + battery backup, ideal for semester exams.",
        category: "Exam Essentials",
        condition: "Mint",
        images: [],
        pricingType: "DAILY",
        price: 20,
        securityDeposit: 150,
        pickupLocation: "Central Library, 1st floor",
    },
    {
        ownerEmail: "priya.sharma@sgtuniversity.org",
        title: "Wildcraft 32L Laptop Backpack",
        description: "Water-resistant padded 16-inch laptop compartment with rain cover included. Great for hackathons.",
        category: "Campus Utility",
        condition: "Like new",
        images: [],
        pricingType: "DAILY",
        price: 30,
        securityDeposit: 200,
        pickupLocation: "Girls Hostel 1, reception",
    },
    {
        ownerEmail: "aarav.sharma@sgtuniversity.org",
        title: "Canon EOS 1500D DSLR + 18-55mm Lens",
        description: "24.1MP DSLR with 18-55mm kit lens, 64GB SD card, charger, and padded sling bag.",
        category: "Electronics",
        condition: "Like new",
        images: [],
        pricingType: "DAILY",
        price: 250,
        securityDeposit: 1500,
        pickupLocation: "Block C Hostel, Gate 2",
    },
    {
        ownerEmail: "kabir.mehta@sgtuniversity.org",
        title: "White Lab Coat (Size L) + Mini Drafter",
        description: "Freshly laundered cotton lab coat paired with an engineering mini drafter for practicals and lab exams.",
        category: "Lab & Engineering",
        condition: "Good",
        images: [],
        pricingType: "DAILY",
        price: 40,
        securityDeposit: 100,
        pickupLocation: "Medical Block C",
    },
    {
        ownerEmail: "priya.sharma@sgtuniversity.org",
        title: "Arduino Uno R3 IoT Starter Kit",
        description: "Complete prototyping kit with breadboard, jumper wires, ultrasonic sensor, and servo motor.",
        category: "Lab & Engineering",
        condition: "Mint",
        images: [],
        pricingType: "DAILY",
        price: 0,
        securityDeposit: 250,
        pickupLocation: "Engineering Block A, Room 204",
    },
];

async function main() {
    console.log("Seeding UniShare database...");

    const admin = await ensureBootstrapAdmin();
    if (admin) {
        console.log(`Admin ready: ${admin.email}`);
    }

    const studentPasswordHash = await bcrypt.hash(DEMO_STUDENT_PASSWORD, 12);
    const userByEmail = new Map();

    for (const s of STUDENTS) {
        const user = await prisma.user.upsert({
            where: { email: s.email },
            update: {
                fullName: s.fullName,
                department: s.department,
                academicYear: s.academicYear,
                studentId: s.studentId,
                bio: s.bio,
                role: "STUDENT",
                emailVerified: true,
                phoneVerified: true,
                verificationStatus: "APPROVED",
                isSuspended: false,
            },
            create: {
                fullName: s.fullName,
                email: s.email,
                phone: s.phone,
                passwordHash: studentPasswordHash,
                role: "STUDENT",
                university: "SGT University",
                department: s.department,
                academicYear: s.academicYear,
                studentId: s.studentId,
                bio: s.bio,
                emailVerified: true,
                phoneVerified: true,
                verificationStatus: "APPROVED",
                avgRating: s.avgRating,
                completedCount: s.completedCount,
                onTimeReturnRate: s.onTimeReturnRate,
            },
        });
        userByEmail.set(user.email, user);
    }
    console.log(`Seeded ${userByEmail.size} approved students.`);

    let createdItems = 0;
    for (const item of ITEMS) {
        const owner = userByEmail.get(item.ownerEmail);
        if (!owner) continue;

        const existing = await prisma.item.findFirst({
            where: { ownerId: owner.id, title: item.title },
        });

        if (!existing) {
            await prisma.item.create({
                data: {
                    ownerId: owner.id,
                    title: item.title,
                    description: item.description,
                    category: item.category,
                    condition: item.condition,
                    images: item.images,
                    pricingType: item.pricingType,
                    price: item.price,
                    securityDeposit: item.securityDeposit,
                    pickupLocation: item.pickupLocation,
                    isActive: true,
                },
            });
            createdItems++;
        }
    }

    const totalItems = await prisma.item.count();
    console.log(`Sample items ready (${createdItems} newly created, ${totalItems} total).`);
    console.log("Demo student credentials:", STUDENTS[0].email, "/", DEMO_STUDENT_PASSWORD);
}

main()
    .catch((err) => {
        console.error("Seed failed:", err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
