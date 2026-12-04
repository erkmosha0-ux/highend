import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// ============================================================
// HIGHEND CAR PROTECTION — Egyptian pricing seed
// Wipes all old services/inventory and replaces with the
// official price list (all in EGP).
// ============================================================

const NEW_SERVICES = [
  // ── 1. الغسيل والتفصيل (WASH) ──
  { code: 'WASH-CAR', name: 'غسيل سيارة (Car Wash)', category: 'WASH', price: 250, warranty: 0 },
  { code: 'WASH-EXT', name: 'غسيل خارجي للسيارة (Exterior Wash)', category: 'WASH', price: 100, warranty: 0 },
  { code: 'WASH-INT', name: 'غسيل داخلي للسيارة (Interior Wash)', category: 'WASH', price: 150, warranty: 0 },
  { code: 'WASH-MOTOR', name: 'غسيل موتور بالكيماوي (Motor Chemical)', category: 'WASH', price: 250, warranty: 0 },
  { code: 'DETAIL-INI', name: 'تفصيل مبدئي (Initial Detailing)', category: 'WASH', price: 300, warranty: 0 },
  { code: 'DETAIL-HALF', name: 'تفصيل نصفي (Half Detailing)', category: 'WASH', price: 400, warranty: 0 },
  { code: 'DETAIL-FULL', name: 'تفصيل كامل (Full Detailing)', category: 'WASH', price: 1600, warranty: 0 },
  { code: 'DETAIL-RIMS', name: 'تفصيل الجنوط (Rims Detailing)', category: 'WASH', price: 500, warranty: 0 },

  // ── 2. الحماية والتغليف — الباقات الرئيسية من البروشور (PROTECTION) ──
  // باقة 3M — ضمان 10 سنوات
  { code: 'PROT-3M-10Y', name: 'باقة 3M (ضمان 10 سنوات) — نانو سيراميك + PPF كامل + عزل حراري', category: 'PROTECTION', price: 45000, warranty: 120, dealershipPrice: 42000, commission: 10000, filmSpecs: '190 Micron Self Healing Hydrophobic High Glossy' },
  // باقة XPEL — ضمان 10 سنوات
  { code: 'PROT-XPEL-10Y', name: 'باقة XPEL (ضمان 10 سنوات) — نانو سيراميك + PPF كامل + عزل حراري', category: 'PROTECTION', price: 47000, warranty: 120, dealershipPrice: 45000, commission: 12000, filmSpecs: '200 Micron Self Healing Hydrophobic High Glossy' },
  // باقة XPEL Verified — مع علامات مائية
  { code: 'PROT-XPEL-VERIFIED', name: 'باقة XPEL Verified (مع علامات مائية) — ضمان 10 سنوات', category: 'PROTECTION', price: 55000, warranty: 120, dealershipPrice: 53000, commission: 13000, filmSpecs: '210 Micron Self Healing Hydrophobic High Glossy' },
  // باقة HEXIS — ضمان 10 سنوات
  { code: 'PROT-HEXIS-10Y', name: 'باقة HEXIS (ضمان 10 سنوات) — نانو سيراميك + PPF كامل + عزل حراري', category: 'PROTECTION', price: 60000, warranty: 120, dealershipPrice: 55000, commission: 15000, filmSpecs: '230 Micron Self Healing Hydrophobic High Glossy' },

  // ── 2b. حماية إضافية — خدمات فردية (PROTECTION) ──
  { code: 'PROT-3M-5Y', name: 'حماية 3M (ضمان 5 سنوات)', category: 'PROTECTION', price: 40000, warranty: 60 },
  { code: 'PROT-DYNO', name: 'حماية داينو (Dyno Protection)', category: 'PROTECTION', price: 50000, warranty: 60 },
  { code: 'PROT-HUD', name: 'حماية شاشة البيانات (HUD Protection)', category: 'PROTECTION', price: 3000, warranty: 36 },
  { code: 'PROT-INT', name: 'الحماية الداخلية (Interior Protection)', category: 'PROTECTION', price: 4000, warranty: 24 },
  { code: 'PROT-HOOD', name: 'حماية الكبوت (Hood Protection)', category: 'PROTECTION', price: 8000, warranty: 60 },
  { code: 'PROT-FF', name: 'حماية الرفارف الأمامية (Front Fenders)', category: 'PROTECTION', price: 3000, warranty: 60 },
  { code: 'PROT-RF', name: 'حماية الرفارف الخلفية (Rear Fenders)', category: 'PROTECTION', price: 7500, warranty: 60 },
  { code: 'PROT-DOOR', name: 'حماية الأبواب (Door Protection)', category: 'PROTECTION', price: 5000, warranty: 60 },
  { code: 'PROT-ROOF', name: 'حماية السقف (Roof Protection)', category: 'PROTECTION', price: 4000, warranty: 60 },
  { code: 'PROT-ROOF-SUV', name: 'حماية سقف دفع رباعي (SUV Roof Protection)', category: 'PROTECTION', price: 8000, warranty: 60 },
  { code: 'PROT-TRUNK', name: 'حماية الشنطة (Trunk Protection)', category: 'PROTECTION', price: 6000, warranty: 60 },
  { code: 'PROT-FBUMP', name: 'حماية الاكصدام الأمامي (Front Bumper)', category: 'PROTECTION', price: 8000, warranty: 60 },
  { code: 'PROT-RBUMP', name: 'حماية الاكصدام الخلفي (Rear Bumper)', category: 'PROTECTION', price: 5000, warranty: 60 },
  { code: 'PROT-HEAT', name: 'حماية العزل الحراري (Heat Insulation Protection)', category: 'PROTECTION', price: 6000, warranty: 36 },
  { code: 'PROT-HEADLIGHT', name: 'حماية المصابيح (Head Light Protection)', category: 'PROTECTION', price: 1500, warranty: 36 },
  { code: 'GLASS-GUARD', name: 'حماية الزجاج (Glass Guard)', category: 'PROTECTION', price: 6000, warranty: 60 },
  { code: 'WRAP-HOOD-TPU', name: 'تغليف الكبوت بولي يوريثان (Hood Wrapping TPU)', category: 'PROTECTION', price: 6000, warranty: 60 },
  { code: 'WRAP-ROOF-SUV-TPU', name: 'تغليف سقف دفع رباعي TPU (SUV Roof Wrapping)', category: 'PROTECTION', price: 8000, warranty: 60 },
  { code: 'WRAP-ROOF-TPU', name: 'تغليف السقف TPU (Roof Wrapping)', category: 'PROTECTION', price: 5000, warranty: 60 },
  { code: 'WRAP-MIRROR-TPU', name: 'تغليف المرايات TPU (Mirror Wrapping)', category: 'PROTECTION', price: 600, warranty: 36 },

  // ── 3. العزل والتظليل (TINTING) ──
  { code: 'HEAT-HALF', name: 'عزل حراري نصف (Half Heat Insulation)', category: 'TINTING', price: 3750, warranty: 36 },
  { code: 'HEAT-FULL', name: 'عزل حراري كامل (Full Heat Insulation)', category: 'TINTING', price: 7500, warranty: 60 },
  { code: 'HEAT-1WIN', name: 'عزل حراري لزجاج واحد (1 Window)', category: 'TINTING', price: 750, warranty: 36 },
  { code: 'HEAT-FR-RE', name: 'عزل حراري أمامي أو خلفي (Front or Rear)', category: 'TINTING', price: 2250, warranty: 36 },
  { code: 'HEAT-PANO', name: 'عزل حراري + بانوراما (Heat Isolation + Panorama)', category: 'TINTING', price: 8000, warranty: 60 },

  // ── 4. التلميع (POLISH) ──
  { code: 'POLISH-1L', name: 'تلميع طبقة واحدة (1 Layer Polish)', category: 'POLISH', price: 1600, warranty: 0 },
  { code: 'POLISH-FULL', name: 'تلميع كامل (Full Polishing)', category: 'POLISH', price: 4000, warranty: 0 },
  { code: 'POLISH-NANO', name: 'تلميع مع نانو سيراميك (Polishing + Nano)', category: 'POLISH', price: 5000, warranty: 12 },
  { code: 'POLISH-INT', name: 'تلميع داخلي (Interior Polishing)', category: 'POLISH', price: 2000, warranty: 0 },
  { code: 'POLISH-LIGHT', name: 'تلميع المصابيح (Headlight Polishing)', category: 'POLISH', price: 800, warranty: 0 },
  { code: 'POLISH-SCRATCH', name: 'إزالة الخدوش بالتلميع (Scratch Polish)', category: 'POLISH', price: 200, warranty: 0 },

  // ── 5. التنظيف بالكيماوي (CHEMICAL) ──
  { code: 'CHEM-DOOR', name: 'تنظيف الأبواب بالكيماوي (Door Chemical)', category: 'CHEMICAL', price: 100, warranty: 0 },
  { code: 'CHEM-ROOF', name: 'تنظيف السقف بالكيماوي (Roof Chemical)', category: 'CHEMICAL', price: 300, warranty: 0 },
  { code: 'CHEM-FLOOR', name: 'تنظيف الأرضية بالكيماوي (Floor Chemical)', category: 'CHEMICAL', price: 300, warranty: 0 },
  { code: 'CHEM-CHAIR', name: 'تنظيف الكراسي بالكيماوي (Chair Chemical)', category: 'CHEMICAL', price: 200, warranty: 0 },
  { code: 'CHEM-BAR', name: 'تنظيف الصالون/البار بالكيماوي (Bar Chemical)', category: 'CHEMICAL', price: 200, warranty: 0 },
]

export async function POST(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const reset = searchParams.get('mode') === 'reset'

    // ── Always wipe services + inventory + BOM ──
    await db.serviceBOM.deleteMany()
    await db.service.deleteMany()
    await db.stockMovement.deleteMany()
    await db.purchaseItem.deleteMany()
    await db.purchase.deleteMany()
    await db.inventoryItem.deleteMany()

    if (reset) {
      // Full wipe of ALL transactional data
      await db.followUpFeedback.deleteMany()
      await db.followUpTask.deleteMany()
      await db.warranty.deleteMany()
      await db.jobOrderLine.deleteMany()
      await db.jobOrder.deleteMany()
      await db.$executeRawUnsafe('DELETE FROM VehicleIntake').catch(() => {})
      await db.payslip.deleteMany()
      await db.commission.deleteMany()
      await db.advance.deleteMany()
      await db.attendance.deleteMany()
      await db.notification.deleteMany()
      await db.auditLog.deleteMany()
      await db.biometricDevice.deleteMany()
      await db.vehicle.deleteMany()
      await db.customer.deleteMany()
      await db.employee.deleteMany()
      await db.user.deleteMany()
      await db.setting.deleteMany()
    } else {
      // Check if customers exist (if not, seed them too)
      const existingCust = await db.customer.count()
      if (existingCust === 0) {
        // continue to seed customers/employees below
      }
    }

    // ── 1. Users + Employees (only if reset or empty) ──
    let users: any[] = []
    let employees: any[] = []
    if (reset || (await db.user.count()) === 0) {
      users = await Promise.all([
        db.user.create({ data: { email: 'admin@he.com', name: 'مدير النظام', role: 'ADMIN' } }),
        db.user.create({ data: { email: 'gm@he.com', name: 'محمود عبد الله', role: 'GM' } }),
        db.user.create({ data: { email: 'sales1@he.com', name: 'أحمد منير', role: 'SALES' } }),
        db.user.create({ data: { email: 'cashier@he.com', name: 'مصطفى رضا', role: 'CASHIER' } }),
        db.user.create({ data: { email: 'tech1@he.com', name: 'كريم سعيد', role: 'TECHNICIAN' } }),
        db.user.create({ data: { email: 'tech2@he.com', name: 'هاني فؤاد', role: 'TECHNICIAN' } }),
      ])
      employees = await Promise.all([
        db.employee.create({ data: { userId: users[1].id, employeeCode: 'HE-001', fullName: 'محمود عبد الله', role: 'GM', phone: '+20 100 111 2222', email: 'gm@he.com', baseSalary: 45000, hourlyRate: 280, overtimeRate: 420, hireDate: new Date('2021-03-01'), shiftStart: '09:00', shiftEnd: '18:00', contractExpiry: new Date('2027-12-31') } }),
        db.employee.create({ data: { userId: users[2].id, employeeCode: 'HE-002', fullName: 'أحمد منير', role: 'SALES', phone: '+20 100 222 3333', email: 'sales1@he.com', baseSalary: 13000, hourlyRate: 80, overtimeRate: 120, hireDate: new Date('2022-06-15'), shiftStart: '10:00', shiftEnd: '19:00' } }),
        db.employee.create({ data: { userId: users[3].id, employeeCode: 'HE-003', fullName: 'مصطفى رضا', role: 'CASHIER', phone: '+20 100 444 5555', email: 'cashier@he.com', baseSalary: 11000, hourlyRate: 70, overtimeRate: 105, hireDate: new Date('2023-01-10'), shiftStart: '11:00', shiftEnd: '20:00' } }),
        db.employee.create({ data: { userId: users[4].id, employeeCode: 'HE-004', fullName: 'كريم سعيد', role: 'TECHNICIAN', phone: '+20 100 555 6666', email: 'tech1@he.com', baseSalary: 16000, hourlyRate: 100, overtimeRate: 150, hireDate: new Date('2021-11-20'), shiftStart: '09:30', shiftEnd: '18:30', biometricUid: 1, nationalIdExpiry: new Date('2026-04-10') } }),
        db.employee.create({ data: { userId: users[5].id, employeeCode: 'HE-005', fullName: 'هاني فؤاد', role: 'TECHNICIAN', phone: '+20 100 666 7777', email: 'tech2@he.com', baseSalary: 14000, hourlyRate: 90, overtimeRate: 135, hireDate: new Date('2023-04-01'), shiftStart: '09:30', shiftEnd: '18:30', biometricUid: 2 } }),
      ])
    }

    // ── 2. Customers + Vehicles (only if reset or empty) ──
    let customers: any[] = []
    let vehicles: any[] = []
    if (reset || (await db.customer.count()) === 0) {
      customers = await Promise.all([
        db.customer.create({ data: { name: 'خالد الشريف', phone: '+20 122 100 1001', email: 'khaled@email.com', nationality: 'مصري', address: 'مدينة نصر، القاهرة', source: 'REFERRAL' } }),
        db.customer.create({ data: { name: 'عائشة حسن', phone: '+20 122 100 1002', email: 'aisha@email.com', nationality: 'مصرية', address: 'المعادي، القاهرة', source: 'SOCIAL' } }),
        db.customer.create({ data: { name: 'محمد العمري', phone: '+20 122 100 1003', email: 'mohamed@email.com', nationality: 'مصري', address: 'الزمالك، القاهرة', source: 'WALK_IN' } }),
        db.customer.create({ data: { name: 'فاطمة الزهراء', phone: '+20 122 100 1004', email: 'fatma@email.com', nationality: 'مصرية', address: 'التجمع الخامس، القاهرة', source: 'REFERRAL' } }),
      ])
      vehicles = await Promise.all([
        db.vehicle.create({ data: { customerId: customers[0].id, make: 'Mercedes', model: 'S-Class', year: 2023, color: 'أسود', licensePlate: 'ق ب 1234', mileage: 18500 } }),
        db.vehicle.create({ data: { customerId: customers[1].id, make: 'Audi', model: 'A6', year: 2021, color: 'رمادي', licensePlate: 'ر س 9012', mileage: 45200 } }),
        db.vehicle.create({ data: { customerId: customers[2].id, make: 'Porsche', model: 'Cayenne', year: 2023, color: 'أزرق', licensePlate: 'ق ع 3456', mileage: 9800 } }),
        db.vehicle.create({ data: { customerId: customers[3].id, make: 'Toyota', model: 'Camry', year: 2020, color: 'فضي', licensePlate: 'د ف 1122', mileage: 61500 } }),
      ])
    }

    // ── 3. Inventory (basic consumables for operations) ──
    const items = await Promise.all([
      db.inventoryItem.create({ data: { sku: 'PPF-ROLL', name: 'رول فيلم حماية PPF', category: 'DIRECT_MATERIAL', unit: 'm²', stockQty: 80, reorderLevel: 20, unitCost: 2500, supplier: 'XPEL Egypt', location: 'A-1' } }),
      db.inventoryItem.create({ data: { sku: 'NANO-50ML', name: 'سيراميك نانو 50ml', category: 'DIRECT_MATERIAL', unit: 'ml', stockQty: 600, reorderLevel: 100, unitCost: 120, supplier: 'Gyeon', location: 'A-2' } }),
      db.inventoryItem.create({ data: { sku: 'TINT-3M', name: 'فيلم تظليل 3M', category: 'DIRECT_MATERIAL', unit: 'm²', stockQty: 120, reorderLevel: 30, unitCost: 350, supplier: '3M Egypt', location: 'B-1' } }),
      db.inventoryItem.create({ data: { sku: 'TPU-ROLL', name: 'رول تغليف TPU', category: 'DIRECT_MATERIAL', unit: 'm²', stockQty: 40, reorderLevel: 10, unitCost: 1800, supplier: 'Hexis', location: 'A-3' } }),
      db.inventoryItem.create({ data: { sku: 'SHAMPOO-5L', name: 'شامبو سيارات مركز 5L', category: 'CONSUMABLE', unit: 'L', stockQty: 80, reorderLevel: 20, unitCost: 80, supplier: 'Meguiars', location: 'C-1' } }),
      db.inventoryItem.create({ data: { sku: 'WAX-1KG', name: 'واكس كرنفلا 1Kg', category: 'CONSUMABLE', unit: 'Kg', stockQty: 25, reorderLevel: 10, unitCost: 200, supplier: 'Auto Glym', location: 'C-2' } }),
      db.inventoryItem.create({ data: { sku: 'POLISH-250', name: 'معجون تلميع 250ml', category: 'CONSUMABLE', unit: 'ml', stockQty: 800, reorderLevel: 200, unitCost: 45, supplier: '3M', location: 'C-3' } }),
      db.inventoryItem.create({ data: { sku: 'TOWEL-MF', name: 'منشفة مايكروفايبر', category: 'CONSUMABLE', unit: 'unit', stockQty: 250, reorderLevel: 50, unitCost: 15, supplier: 'Local', location: 'D-1' } }),
      db.inventoryItem.create({ data: { sku: 'CLAY-BAR', name: 'كتلة تنظيف طينية', category: 'CONSUMABLE', unit: 'unit', stockQty: 40, reorderLevel: 15, unitCost: 60, supplier: 'Chemical Guys', location: 'D-2' } }),
      db.inventoryItem.create({ data: { sku: 'WHEEL-1L', name: 'منظف جنط 1L', category: 'CONSUMABLE', unit: 'L', stockQty: 18, reorderLevel: 25, unitCost: 100, supplier: 'Sonax', location: 'D-3' } }),
      db.inventoryItem.create({ data: { sku: 'GLASS-5L', name: 'منظف زجاج 5L', category: 'CONSUMABLE', unit: 'L', stockQty: 60, reorderLevel: 20, unitCost: 40, supplier: 'Local', location: 'C-4' } }),
      db.inventoryItem.create({ data: { sku: 'PAD-6', name: 'باد تلميع 6 بوصة', category: 'CONSUMABLE', unit: 'unit', stockQty: 35, reorderLevel: 10, unitCost: 30, supplier: '3M', location: 'D-4' } }),
      db.inventoryItem.create({ data: { sku: 'TAPE-MASK', name: 'شريط لاصق سيارات', category: 'CONSUMABLE', unit: 'roll', stockQty: 8, reorderLevel: 15, unitCost: 15, supplier: 'Local', location: 'D-5' } }),
      db.inventoryItem.create({ data: { sku: 'FRESH-100', name: 'معطر جو 100ml', category: 'RETAIL', unit: 'unit', stockQty: 120, reorderLevel: 30, unitCost: 25, salePrice: 80, supplier: 'Little Tree', location: 'E-1' } }),
    ])

    // ── 4. Services — THE NEW PRICE LIST ──
    const services = await Promise.all(
      NEW_SERVICES.map(s =>
        db.service.create({
          data: {
            code: s.code,
            name: s.name,
            category: s.category,
            defaultPrice: s.price,
            estDurationMin: s.category === 'WASH' ? 30 : s.category === 'POLISH' || s.category === 'CHEMICAL' ? 120 : 480,
            warrantyMonths: s.warranty || 0,
          },
        })
      )
    )

    // ── 5. ServiceBOM (basic linkages) ──
    const findSvc = (code: string) => services.find(s => s.code === code)
    const findItem = (sku: string) => items.find(i => i.sku === sku)
    const bomPairs: [string, string, number][] = [
      ['WASH-CAR', 'SHAMPOO-5L', 0.05],
      ['WASH-EXT', 'SHAMPOO-5L', 0.03],
      ['WASH-INT', 'SHAMPOO-5L', 0.04],
      ['DETAIL-FULL', 'SHAMPOO-5L', 0.1],
      ['DETAIL-FULL', 'WAX-1KG', 0.05],
      ['DETAIL-RIMS', 'WHEEL-1L', 0.1],
      ['POLISH-1L', 'POLISH-250', 30],
      ['POLISH-FULL', 'POLISH-250', 50],
      ['POLISH-NANO', 'POLISH-250', 40],
      ['POLISH-NANO', 'NANO-50ML', 20],
      ['PROT-HOOD', 'PPF-ROLL', 5],
      ['PROT-DOOR', 'PPF-ROLL', 3],
      ['WRAP-HOOD-TPU', 'TPU-ROLL', 5],
      ['WRAP-ROOF-TPU', 'TPU-ROLL', 4],
      ['HEAT-FULL', 'TINT-3M', 8],
      ['HEAT-HALF', 'TINT-3M', 4],
    ]
    for (const [svcCode, itemSku, qty] of bomPairs) {
      const svc = findSvc(svcCode)
      const item = findItem(itemSku)
      if (svc && item) {
        await db.serviceBOM.create({ data: { serviceId: svc.id, inventoryItemId: item.id, quantity: qty, unit: item.unit } })
      }
    }

    // ── 6. Job Orders (demo data) ──
    if (reset && customers.length > 0 && vehicles.length > 0 && services.length > 0) {
      const today = new Date()
      const mkDate = (daysAgo: number) => new Date(today.getTime() - daysAgo * 24 * 3600 * 1000)

      const jobData = [
        { days: 1, cust: 0, veh: 0, svcIdx: 22, status: 'COMPLETED', paid: 'PAID', method: 'CARD' },
        { days: 2, cust: 1, veh: 1, svcIdx: 24, status: 'COMPLETED', paid: 'PAID', method: 'TRANSFER' },
        { days: 3, cust: 2, veh: 2, svcIdx: 0, status: 'COMPLETED', paid: 'PAID', method: 'CASH' },
        { days: 4, cust: 3, veh: 3, svcIdx: 28, status: 'COMPLETED', paid: 'PAID', method: 'CARD' },
        { days: 5, cust: 0, veh: 0, svcIdx: 50, status: 'COMPLETED', paid: 'PAID', method: 'CASH' },
        { days: 6, cust: 1, veh: 1, svcIdx: 43, status: 'IN_PROGRESS', paid: 'UNPAID', method: null },
        { days: 7, cust: 2, veh: 2, svcIdx: 45, status: 'PENDING', paid: 'UNPAID', method: null },
      ]

      let jobCounter = 0
      for (const jd of jobData) {
        jobCounter++
        const svc = services[jd.svcIdx] || services[0]
        const price = svc.defaultPrice
        const job = await db.jobOrder.create({
          data: {
            jobNo: `HE-2026-${String(jobCounter).padStart(3, '0')}`,
            customerId: customers[jd.cust].id,
            vehicleId: vehicles[jd.veh].id,
            status: jd.status,
            subtotal: price,
            discount: 0,
            tax: 0,
            total: price,
            paymentMethod: jd.method,
            paymentStatus: jd.paid,
            paidAmount: jd.paid === 'PAID' ? price : 0,
            createdAt: mkDate(jd.days),
            lines: {
              create: [{
                serviceId: svc.id,
                description: svc.name,
                qty: 1,
                unitPrice: price,
                discount: 0,
                total: price,
                technicianCommission: Math.round(price * 0.06),
                salesCommission: Math.round(price * 0.03),
              }],
            },
          },
        })

        // Warranty for completed jobs with warranty
        if ((jd.status === 'COMPLETED') && svc.warrantyMonths > 0) {
          const issuedAt = mkDate(jd.days)
          const expiresAt = new Date(issuedAt)
          expiresAt.setMonth(expiresAt.getMonth() + svc.warrantyMonths)
          await db.warranty.create({
            data: {
              serialNumber: `W-2026-${String(5000 + jobCounter).slice(1)}`,
              jobOrderId: job.id,
              vehicleId: vehicles[jd.veh].id,
              serviceType: svc.name,
              issuedAt,
              expiresAt,
            },
          })
        }

        // Follow-ups for completed jobs
        if (jd.status === 'COMPLETED') {
          for (const m of [1, 2, 3]) {
            const due = new Date(mkDate(jd.days))
            due.setMonth(due.getMonth() + m)
            await db.followUpTask.create({
              data: {
                customerId: customers[jd.cust].id,
                vehicleId: vehicles[jd.veh].id,
                jobOrderId: job.id,
                type: m === 1 ? 'MAINTENANCE' : m === 2 ? 'FEEDBACK' : 'WARRANTY_CHECK',
                dueDate: due,
                triggerMonths: m,
                priority: 'MEDIUM',
                status: 'PENDING',
              },
            })
          }
        }
      }
    }

    // ── 7. Attendance (last 7 days) ──
    if (reset && employees.length > 0) {
      const today = new Date()
      for (let d = 0; d < 7; d++) {
        for (const emp of employees) {
          if (!emp.userId) continue
          const checkIn = new Date(today)
          checkIn.setDate(checkIn.getDate() - d)
          checkIn.setHours(9, 30 + Math.floor(Math.random() * 25), 0, 0)
          const late = checkIn.getHours() > 9 || (checkIn.getHours() === 9 && checkIn.getMinutes() > 45)
          const checkOut = new Date(checkIn)
          checkOut.setHours(18, Math.floor(Math.random() * 30), 0, 0)
          await db.attendance.create({
            data: {
              employeeId: emp.id,
              userId: emp.userId,
              checkIn,
              checkOut,
              source: 'BIOMETRIC',
              deviceSn: 'ZK-001',
              lateMinutes: late ? 15 : 0,
              overtimeMinutes: Math.floor(Math.random() * 60),
              shiftMinutes: 510,
              status: late ? 'LATE' : 'PRESENT',
            },
          })
        }
      }
    }

    // ── 8. Notifications + Devices + Settings (only if reset) ──
    if (reset) {
      await Promise.all([
        db.notification.create({ data: { broadcast: true, title: 'تم تحديث قائمة الأسعار', message: 'تم استبدال كل الخدمات بالأسعار الجديدة', category: 'SYSTEM', severity: 'INFO' } }),
        db.notification.create({ data: { broadcast: true, title: 'مخزون منخفض', message: 'شريط لاصق سيارات أقل من الحد الأدنى', category: 'LOW_STOCK', severity: 'WARNING' } }),
      ])
      await db.biometricDevice.create({ data: { name: 'البوابة الرئيسية', brand: 'ZKTECO', serial: 'ZK-001', pushMode: 'WEBHOOK', lastSyncAt: new Date(), active: true } })
      await db.setting.create({ data: { key: 'company.name', value: 'HIGHEND CAR PROTECTION' } })
      await db.setting.create({ data: { key: 'company.currency', value: 'EGP' } })
    }

    return NextResponse.json({
      ok: true,
      message: 'تم تحديث الأسعار بنجاح',
      counts: {
        services: services.length,
        inventory: items.length,
        customers: customers.length || (await db.customer.count()),
        employees: employees.length || (await db.employee.count()),
      },
    })
  } catch (e: any) {
    console.error('seed error', e)
    return NextResponse.json({ error: e.message, stack: e.stack }, { status: 500 })
  }
}
