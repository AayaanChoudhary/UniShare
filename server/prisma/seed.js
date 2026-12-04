import "../src/config/env.js";
import bcrypt from "bcryptjs";
import { prisma } from "../src/config/db.js";
import { ensureBootstrapAdmin } from "../src/utils/bootstrapAdmin.js";

const DEMO_STUDENT_PASSWORD = process.env.SEED_STUDENT_PASSWORD || "Student@123";

const CATEGORIES = [
    { name: "Electronics", slug: "electronics", description: "Cameras, headphones, laptops, power banks & tech gear", icon: "cpu" },
    { name: "Exam Essentials", slug: "exam-essentials", description: "Scientific calculators, geometry boxes, lab manuals", icon: "calculator" },
    { name: "Lab & Engineering", slug: "lab-engineering", description: "Lab coats, mini drafters, Arduino & robotics kits", icon: "flask" },
    { name: "Campus Utility", slug: "campus-utility", description: "Backpacks, umbrellas, extension boards, cycle locks", icon: "backpack" },
    { name: "Books & Notes", slug: "books-notes", description: "Textbooks, solved PYQs, reference guides", icon: "book" },
    { name: "Sports & Fitness", slug: "sports-fitness", description: "Badminton rackets, cricket kits, yoga mats", icon: "trophy" },
    { name: "Musical Instruments", slug: "musical-instruments", description: "Acoustic guitars, keyboards, studio mics", icon: "music" },
];

const STUDENTS = [
    {
        fullName: "Priya Sharma",
        email: "priya.sharma@sgtuniversity.org",
        phone: "9811001101",
        department: "Faculty of Engineering & Technology",
        academicYear: "3rd Year",
        studentId: "SGT20230101",
        bio: "B.Tech CSE student. Happy to share electronics, calculators, and lab essentials.",
        verificationStatus: "APPROVED",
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
        verificationStatus: "APPROVED",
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
        verificationStatus: "APPROVED",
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
        verificationStatus: "APPROVED",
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
        verificationStatus: "APPROVED",
        avgRating: 4.8,
        completedCount: 19,
        onTimeReturnRate: 97.5,
    },
    {
        fullName: "Siddharth Jain",
        email: "siddharth.jain@sgtuniversity.org",
        phone: "9811001108",
        department: "Faculty of Engineering & Technology",
        academicYear: "2nd Year MCA",
        studentId: "SGT20240112",
        bio: "Boys Hostel 2. Lending laptop backpacks, extension boards, and travel gear.",
        verificationStatus: "APPROVED",
        avgRating: 4.9,
        completedCount: 18,
        onTimeReturnRate: 99.0,
    },
    {
        fullName: "Karanveer Gill",
        email: "karanveer.2401@sgtuniversity.org",
        phone: "9811001106",
        department: "Faculty of Engineering & Technology",
        academicYear: "2nd Year",
        studentId: "SGT20241088",
        bio: "B.Tech CSE sophomore waiting for SGT University ID verification.",
        verificationStatus: "PENDING",
        avgRating: 5.0,
        completedCount: 0,
        onTimeReturnRate: 100.0,
    },
    {
        fullName: "Mehak Kapoor",
        email: "mehak.2314@sgtuniversity.org",
        phone: "9811001107",
        department: "Faculty of Dental Sciences",
        academicYear: "3rd Year",
        studentId: "SGT20230452",
        bio: "BDS 3rd year student.",
        verificationStatus: "PENDING",
        avgRating: 5.0,
        completedCount: 0,
        onTimeReturnRate: 100.0,
    },
];

const ITEMS = [
    {
        ownerEmail: "rohan.malhotra@sgtuniversity.org",
        title: "Sony WH-1000XM4 Headphones",
        description: "Noise-cancelling wireless headphones, 30-hour battery. Comes with carrying case and USB-C cable. Return fully charged.",
        category: "Electronics",
        condition: "Like new",
        images: ["/SONYHeadphones.png"],
        tags: ["headphones", "sony", "noise-cancelling", "audio", "hackathon", "focus"],
        pricingType: "DAILY",
        price: 50,
        securityDeposit: 0,
        pickupLocation: "Block C Hostel, ground floor",
    },
    {
        ownerEmail: "riya.verma@sgtuniversity.org",
        title: "Casio fx-991EX ClassWiz Calculator",
        description: "Natural textbook display with 552 scientific functions. Solar + battery backup, ideal for semester exams.",
        category: "Exam Essentials",
        condition: "Mint",
        images: ["/Calculator2.png"],
        tags: ["calculator", "casio", "scientific", "exam", "mid-sem", "maths"],
        pricingType: "DAILY",
        price: 20,
        securityDeposit: 0,
        pickupLocation: "Central Library, 1st floor",
    },
    {
        ownerEmail: "siddharth.jain@sgtuniversity.org",
        title: "Wildcraft 32L Laptop Backpack",
        description: "Water-resistant padded 16-inch laptop compartment with rain cover included. Great for hackathons and weekend trips.",
        category: "Campus Utility",
        condition: "Like new",
        images: ["/backpack.png"],
        tags: ["backpack", "bag", "laptop bag", "travel", "hackathon", "wildcraft"],
        pricingType: "DAILY",
        price: 30,
        securityDeposit: 0,
        pickupLocation: "Boys Hostel 2, ground floor",
    },
    {
        ownerEmail: "aarav.sharma@sgtuniversity.org",
        title: "Canon EOS 1500D DSLR + 18-55mm Lens",
        description: "24.1MP DSLR with 18-55mm kit lens, 64GB SD card, charger, and padded sling bag. Ready for SGT Fest & media shoots.",
        category: "Electronics",
        condition: "Like new",
        images: ["/DSLRcamera.png"],
        tags: ["dslr", "camera", "canon", "photography", "sgt fest", "lens"],
        pricingType: "DAILY",
        price: 250,
        securityDeposit: 0,
        pickupLocation: "Block C Hostel, Gate 2",
    },
    {
        ownerEmail: "kabir.mehta@sgtuniversity.org",
        title: "White Lab Coat (Size L) + Mini Drafter",
        description: "Freshly laundered cotton lab coat paired with an engineering mini drafter for practicals and lab exams.",
        category: "Lab & Engineering",
        condition: "Good",
        images: ["/LABcoat.png"],
        tags: ["lab coat", "apron", "mini drafter", "practical", "chemistry", "dental"],
        pricingType: "DAILY",
        price: 40,
        securityDeposit: 0,
        pickupLocation: "Medical Block C",
    },
    {
        ownerEmail: "priya.sharma@sgtuniversity.org",
        title: "Arduino Uno R3 IoT Starter Kit",
        description: "Complete prototyping kit with breadboard, jumper wires, ultrasonic sensor, DHT11, and servo motor. Affordable student rate for campus projects.",
        category: "Lab & Engineering",
        condition: "Mint",
        images: ["/arduinoKit.png"],
        tags: ["arduino", "iot", "sensors", "breadboard", "robotics", "hackathon"],
        pricingType: "DAILY",
        price: 40,
        securityDeposit: 0,
        pickupLocation: "Engineering Block A, Room 204",
    },
    {
        ownerEmail: "riya.verma@sgtuniversity.org",
        title: "B.Tech 1st Yr Engineering Mechanics Set",
        description: "Complete 1st-year solved notes, textbook, and drawing instrument box for semester exam prep.",
        category: "Books & Notes",
        condition: "Good",
        images: ["/engineeringKit.png"],
        tags: ["textbook", "notes", "mechanics", "btech", "drawing", "exam"],
        pricingType: "DAILY",
        price: 25,
        securityDeposit: 0,
        pickupLocation: "Central Library, Reading Hall",
    },
];

async function main() {
    console.log("Seeding UniShare database...");

    const admin = await ensureBootstrapAdmin();
    if (admin) {
        console.log(`Admin ready: ${admin.email}`);
    }

    for (const cat of CATEGORIES) {
        await prisma.category.upsert({
            where: { slug: cat.slug },
            update: { name: cat.name, description: cat.description, icon: cat.icon, isActive: true },
            create: cat,
        });
    }
    console.log(`Seeded ${CATEGORIES.length} campus categories.`);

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
                verificationStatus: s.verificationStatus,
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
                verificationStatus: s.verificationStatus,
                avgRating: s.avgRating,
                completedCount: s.completedCount,
                onTimeReturnRate: s.onTimeReturnRate,
            },
        });
        userByEmail.set(user.email, user);
    }
    console.log(`Seeded ${userByEmail.size} student accounts.`);

    const seededItems = [];
    for (const item of ITEMS) {
        const owner = userByEmail.get(item.ownerEmail);
        if (!owner) continue;

        let record = await prisma.item.findFirst({
            where: { ownerId: owner.id, title: item.title },
        });

        if (!record) {
            record = await prisma.item.create({
                data: {
                    ownerId: owner.id,
                    title: item.title,
                    description: item.description,
                    category: item.category,
                    condition: item.condition,
                    images: item.images,
                    tags: item.tags,
                    pricingType: item.pricingType,
                    price: item.price,
                    securityDeposit: item.securityDeposit,
                    pickupLocation: item.pickupLocation,
                    isActive: true,
                    isArchived: false,
                },
            });
        } else if (record.images.length === 0 && item.images.length > 0) {
            record = await prisma.item.update({
                where: { id: record.id },
                data: { images: item.images, tags: item.tags },
            });
        }
        seededItems.push(record);
    }
    console.log(`Sample items ready (${seededItems.length} items).`);

    const priya = userByEmail.get("priya.sharma@sgtuniversity.org");
    const rohan = userByEmail.get("rohan.malhotra@sgtuniversity.org");
    const riya = userByEmail.get("riya.verma@sgtuniversity.org");
    const aarav = userByEmail.get("aarav.sharma@sgtuniversity.org");

    const calcItem = seededItems.find((i) => i.title.includes("Casio"));
    const dslrItem = seededItems.find((i) => i.title.includes("Canon"));
    const headphonesItem = seededItems.find((i) => i.title.includes("Sony"));

    if (priya && riya && calcItem) {
        const existingBookings = await prisma.booking.count();
        if (existingBookings === 0) {
            const now = new Date();
            const in1h = new Date(now.getTime() + 60 * 60 * 1000);
            const in25h = new Date(in1h.getTime() + 24 * 60 * 60 * 1000);

            const b1 = await prisma.booking.create({
                data: {
                    itemId: calcItem.id,
                    borrowerId: priya.id,
                    lenderId: riya.id,
                    startTime: in1h,
                    endTime: in25h,
                    durationHours: 24,
                    rentalAmount: 20,
                    commissionAmount: 2,
                    totalAmount: 22,
                    depositAmount: 0,
                    status: "APPROVED",
                    pickupPin: "5521",
                    returnPin: "8842",
                    pickupConditionNotes: "Agreed: mint screen, protective slide cover included.",
                },
            });

            await prisma.message.createMany({
                data: [
                    {
                        bookingId: b1.id,
                        senderId: riya.id,
                        content: "Hi Priya! Your calculator request is approved. Meet near Central Library 1st floor before lecture.",
                        isRead: false,
                    },
                    {
                        bookingId: b1.id,
                        senderId: priya.id,
                        content: "Thanks Riya! I'll be at Central Library at 10 AM with the Pickup PIN ready.",
                        isRead: true,
                    },
                ],
            });

            if (aarav && dslrItem) {
                const start2 = new Date(now.getTime() + 2 * 60 * 60 * 1000);
                const end2 = new Date(start2.getTime() + 6 * 60 * 60 * 1000);
                await prisma.booking.create({
                    data: {
                        itemId: dslrItem.id,
                        borrowerId: rohan.id,
                        lenderId: aarav.id,
                        startTime: start2,
                        endTime: end2,
                        durationHours: 6,
                        rentalAmount: 63,
                        commissionAmount: 6,
                        totalAmount: 69,
                        depositAmount: 0,
                        status: "REQUESTED",
                        pickupPin: "7319",
                        returnPin: "4408",
                    },
                });
            }

            if (rohan && headphonesItem) {
                const pastStart = new Date(now.getTime() - 48 * 60 * 60 * 1000);
                const pastEnd = new Date(now.getTime() - 24 * 60 * 60 * 1000);
                const returnedBooking = await prisma.booking.create({
                    data: {
                        itemId: headphonesItem.id,
                        borrowerId: priya.id,
                        lenderId: rohan.id,
                        startTime: pastStart,
                        endTime: pastEnd,
                        durationHours: 24,
                        rentalAmount: 50,
                        commissionAmount: 5,
                        totalAmount: 55,
                        depositAmount: 0,
                        status: "RETURNED",
                        pickupPin: "3120",
                        returnPin: "9044",
                        pickupConditionNotes: "Clean earpads, carry case and USB-C cable present, 95% battery.",
                        returnConditionNotes: "Returned clean with carry case and USB-C cable, 90% battery.",
                        aiConditionReport: JSON.stringify({
                            integrityScore: 99,
                            summary: "No new wear detected. All accessories verified and returned on time.",
                            flags: [],
                            needsDisputeReview: false,
                        }),
                        actualReturnedAt: new Date(pastEnd.getTime() - 15 * 60 * 1000),
                    },
                });

                await prisma.review.create({
                    data: {
                        bookingId: returnedBooking.id,
                        reviewerId: priya.id,
                        targetUserId: rohan.id,
                        rating: 5,
                        comment: "Super punctual handover at Block C Hostel and headphones worked great for my study sprint!",
                    },
                });
            }

            await prisma.notification.createMany({
                data: [
                    {
                        userId: priya.id,
                        title: "Booking Approved: Casio fx-991EX",
                        body: "Riya Verma approved your request. Pickup PIN: 5521 at Central Library.",
                        type: "BOOKING",
                        link: "/orders",
                    },
                    {
                        userId: priya.id,
                        title: "Verified SGT Student Badge Active",
                        body: "Your University ID is verified. You can now book and list campus gear.",
                        type: "VERIFICATION",
                        link: "/profile",
                    },
                ],
            });
        }
    }

    const existingNeeds = await prisma.needRequest.count();
    if (existingNeeds === 0 && priya && rohan) {
        const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
        await prisma.needRequest.create({
            data: {
                requesterId: rohan.id,
                rawPrompt: "Need a Casio scientific calculator and an Arduino sensor kit for tomorrow 9 AM lab under ₹80",
                maxBudget: 80,
                neededBy: tomorrow,
                category: "Exam Essentials",
                aiParsedSummary: "Parsed 2 academic/lab items needed within ₹80 budget for tomorrow morning.",
                parsedByAi: true,
                matchStatus: "COMPLETE",
                items: {
                    create: [
                        {
                            itemName: "Casio Scientific Calculator",
                            category: "Exam Essentials",
                            quantity: 1,
                            matchedItemId: calcItem?.id || null,
                            matchScore: 0.96,
                            matchReason: "Exact model match at ₹20/day near Central Library",
                        },
                        {
                            itemName: "Arduino Uno R3 Kit",
                            category: "Lab & Engineering",
                            quantity: 1,
                            matchedItemId: seededItems.find((i) => i.title.includes("Arduino"))?.id || null,
                            matchScore: 0.94,
                            matchReason: "Available at Engineering Block A for ₹40/day",
                        },
                    ],
                },
            },
        });
    }

    console.log("Demo student credentials:", STUDENTS[0].email, "/", DEMO_STUDENT_PASSWORD);
    console.log("Demo admin credentials:", process.env.ADMIN_EMAIL || "admin@sgtuniversity.org");
}

main()
    .catch((err) => {
        console.error("Seed failed:", err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
