/**
 * Centralized Thai UI copy.
 * Structured as a plain typed dictionary so additional languages (e.g. English)
 * can be added later without modifying component logic.
 */
export const th = {
  appName: 'พิมพ์ที่อยู่ส่งอาหาร',
  appSubtitle: 'ค้นหาไว · พิมพ์ใบปะหน้า 1 แตะ',

  nav: {
    customers: 'ลูกค้า',
    add: 'เพิ่มลูกค้า',
    settings: 'ตั้งค่า',
  },

  pwa: {
    installBtn: 'ติดตั้งแอป',
    iosBtn: 'วิธีติดตั้งบน iPhone',
    iosTitle: 'ติดตั้งแอปลงหน้าจอโฮม (iOS)',
    iosStep1: '1. แตะปุ่ม "แชร์" (Share) ที่แถบด้านล่างหรือด้านบนของ Safari',
    iosStep2: '2. เลื่อนลงแล้วเลือก "เพิ่มไปยังหน้าจอโฮม" (Add to Home Screen)',
    iosStep3: '3. แตะ "เพิ่ม" เพื่อเปิดใช้งานเต็มจอแบบแอปและใช้งานออฟไลน์',
    close: 'เข้าใจแล้ว',
    offlineBanner: 'โหมดออฟไลน์ — ข้อมูลทั้งหมดทำงานบนเครื่องของคุณ',
  },

  printerStatus: {
    connected: 'เครื่องพิมพ์พร้อมใช้งาน',
    connecting: 'กำลังเชื่อมต่อเครื่องพิมพ์...',
    reconnecting: 'กำลังเชื่อมต่อเครื่องพิมพ์เดิม...',
    printing: 'กำลังส่งข้อมูลพิมพ์...',
    disconnected: 'ยังไม่เชื่อมต่อเครื่องพิมพ์',
    unsupported: 'เบราว์เซอร์นี้ไม่รองรับ Bluetooth',
    connectAction: 'เชื่อมต่อ',
    disconnectAction: 'ตัดการเชื่อมต่อ',
    tapToConnect: 'แตะเพื่อเชื่อมต่อเครื่องพิมพ์',
  },

  search: {
    placeholder: 'พิมพ์บ้านเลขที่, หมู่บ้าน, ชื่อ หรือเบอร์โทร เพื่อค้นหา...',
    clear: 'ล้างคำค้นหา',
    resultsCount: (shown: number, total: number) =>
      shown === total ? `พบ ${total.toLocaleString()} ราย` : `แสดง ${shown.toLocaleString()} จาก ${total.toLocaleString()} ราย`,
    loadMore: (remaining: number) => `แสดงเพิ่มอีก (เหลือ ${remaining.toLocaleString()} ราย)`,
    noResultsTitle: 'ไม่พบข้อมูลลูกค้าที่ค้นหา',
    noResultsDesc: 'ลองพิมพ์เฉพาะบ้านเลขที่ ชื่อหมู่บ้าน ชื่อลูกค้า หรือเบอร์โทรศัพท์แบบไม่ต้องเว้นวรรค',
    addWithSearchName: (query: string) => `เพิ่มลูกค้าใหม่ "${query}"`,
    promptTitle: 'ค้นหาลูกค้าเพื่อพิมพ์ใบปะหน้า',
    promptDesc: (total: number) =>
      `มีข้อมูลลูกค้าในเครื่อง ${total.toLocaleString()} ราย — พิมพ์บ้านเลขที่ ชื่อลูกค้า หรือเบอร์โทรในช่องค้นหาด้านบนเพื่อแสดงรายชื่อและสั่งพิมพ์`,
    showAllBtn: (total: number) => `ดูลูกค้าทั้งหมด (${total.toLocaleString()})`,
    hideAllBtn: 'ซ่อนรายชื่อทั้งหมด',
    showRecentBtn: 'ดูลูกค้าที่พิมพ์ล่าสุด',
    hideRecentBtn: 'ซ่อนรายการล่าสุด',
  },

  home: {
    frequentTitle: 'ลูกค้าที่พิมพ์ล่าสุด',
    allCustomersTitle: 'รายชื่อลูกค้าทั้งหมด',
    backupReminderTitle: 'ยังไม่ได้สำรองข้อมูลนานกว่า 7 วัน',
    backupReminderDesc: 'แนะนำให้สำรองรายชื่อลูกค้าเก็บไว้ในเครื่องหรือ Google Drive / LINE เพื่อกันข้อมูลสูญหาย',
    backupNow: 'สำรองข้อมูลตอนนี้',
    dismissReminder: 'ไว้ทีหลัง',
    selectCustomerHint: 'ค้นหาและเลือกลูกค้าทางซ้ายเพื่อดูตัวอย่างใบปะหน้าหรือสั่งพิมพ์',
    totalCustomers: (count: number) => `ทั้งหมด ${count.toLocaleString()} ราย`,
    customerCardTitle: 'พิมพ์ที่อยู่ลูกค้า',
  },

  emptyState: {
    title: 'ยังไม่มีรายชื่อลูกค้าในเครื่อง',
    description: 'บันทึกลูกค้าครั้งเดียว ค้นหาบ้านเลขที่หรือซอยแล้วสั่งพิมพ์ใบปะหน้าตัวใหญ่ให้ไรเดอร์ได้ทันที',
    addFirstBtn: 'เพิ่มลูกค้าคนแรก',
    loadSampleBtn: 'ลองเพิ่มข้อมูลตัวอย่าง 5 ราย',
    sampleLoadedToast: 'เพิ่มลูกค้าตัวอย่าง 5 รายเรียบร้อยแล้ว',
  },

  customerCard: {
    printBtn: 'พิมพ์',
    printWithNoteBtn: 'พิมพ์ + หมายเหตุออเดอร์',
    printedCount: (count: number) => `พิมพ์ ${count.toLocaleString()} ครั้ง`,
    neverPrinted: 'ยังไม่เคยพิมพ์',
    lastPrinted: (relative: string) => `ล่าสุด ${relative}`,
    editBtn: 'แก้ไข',
    deleteBtn: 'ลบ',
    callLabel: 'โทร',
    noteLabel: 'หมายเหตุประจำ',
  },

  form: {
    addTitle: 'เพิ่มลูกค้าใหม่',
    editTitle: 'แก้ไขข้อมูลลูกค้า',
    indexSectionTitle: 'ค้นหาด่วนจากบ้านเลขที่ (Index)',
    indexPlaceholder: 'พิมพ์บ้านเลขที่เพื่อเรียกข้อมูลเดิมมาแก้ไข เช่น 128/45',
    indexHint: 'พิมพ์บ้านเลขที่แล้วเลือกรายชื่อที่พบ เพื่อดึงข้อมูลมาแก้ไขได้ทันที',
    indexNoMatch: 'ไม่พบลูกค้าที่มีบ้านเลขที่นี้ (สามารถกรอกข้อมูลใหม่ด้านล่างได้เลย)',
    indexEditingBadge: (houseNumber: string) => `กำลังแก้ไขข้อมูลบ้านเลขที่ ${houseNumber}`,
    indexResetToNew: 'เปลี่ยนเป็นเพิ่มรายใหม่',
    houseNumberLabel: 'บ้านเลขที่ *',
    houseNumberPlaceholder: 'เช่น 128/45 ซอย 7',
    houseNumberRequired: 'กรุณากรอกบ้านเลขที่',
    villageNameLabel: 'ชื่อหมู่บ้าน / โครงการ',
    villageNamePlaceholder: 'เช่น หมู่บ้านพฤกษา เฟส 2 (หลังสีครีม)',
    nameLabel: 'ชื่อลูกค้า',
    namePlaceholder: 'เช่น พี่ฝน / คุณสมชาย (ไม่บังคับ)',
    phoneLabel: 'เบอร์โทร',
    phonePlaceholder: 'เช่น 081-234-5678',
    noteLabel: 'หมายเหตุ',
    notePlaceholder: 'เช่น ฝากป้อมยามได้เลย (กด Enter เพื่อขึ้นบรรทัดใหม่ได้อิสระ)',
    saveBtn: 'บันทึกข้อมูล',
    saveAndPrintBtn: 'บันทึกและพิมพ์ทันที',
    cancelBtn: 'ยกเลิก',
    nameRequired: 'กรุณากรอกชื่อลูกค้า',
    addressRequired: 'กรุณากรอกบ้านเลขที่',
    duplicateTitle: 'พบข้อมูลลูกค้าซ้ำในระบบ',
    duplicateModalSubtitle: (count: number) =>
      `พบรายชื่อหรือข้อมูลเดิมที่ตรงกัน ${count.toLocaleString()} รายการ กรุณาตรวจสอบข้อมูลที่มีอยู่ก่อนตัดสินใจบันทึก:`,
    duplicateDesc: (
      reasons: string[],
      existingName: string,
      existingAddress: string,
      existingPhone: string
    ) =>
      `ข้อมูลซ้ำ (${reasons.join(' · ')}) กับ "${existingName}" · ${existingAddress}${existingPhone ? ` · โทร ${existingPhone}` : ''} ต้องการดำเนินการอย่างไร?`,
    duplicateReasonHouse: 'บ้านเลขที่ตรงกัน',
    duplicateReasonPhone: 'เบอร์โทรตรงกัน',
    duplicateReasonName: 'ชื่อลูกค้าตรงกัน',
    duplicateInlineHeader: (count: number) =>
      `แจ้งเตือนข้อมูลซ้ำ: พบรายชื่อที่มีอยู่แล้ว ${count.toLocaleString()} ราย`,
    duplicateInlineNotice: (reasons: string[], existingName: string, existingHouse: string) =>
      `ข้อมูลนี้เคยบันทึกไว้แล้ว (${reasons.join(', ')}) : ${existingHouse} · ${existingName}`,
    editExistingBtn: 'เปิดแก้ไขข้อมูลเดิม',
    duplicatePhoneTitle: 'พบเบอร์โทรศัพท์ซ้ำในระบบ',
    duplicatePhoneDesc: (existingName: string, existingAddress: string) =>
      `เบอร์นี้มีอยู่แล้วในชื่อ "${existingName}" (${existingAddress}) ต้องการบันทึกซ้ำหรือไม่?`,
    confirmSaveDuplicate: 'ยืนยันบันทึกซ้ำเป็นรายใหม่',
    openExisting: 'ดูข้อมูลเดิม',
    savedToast: 'บันทึกข้อมูลลูกค้าเรียบร้อย',
    updatedToast: 'อัปเดตข้อมูลลูกค้าเรียบร้อย',
  },

  deleteModal: {
    title: 'ยืนยันการลบลูกค้า',
    message: (name: string) => `ต้องการลบข้อมูลของ "${name}" ออกจากเครื่องหรือไม่? การลบไม่สามารถกู้คืนได้`,
    confirmBtn: 'ลบข้อมูล',
    cancelBtn: 'ยกเลิก',
    deletedToast: 'ลบข้อมูลลูกค้าแล้ว',
  },

  orderNoteModal: {
    title: 'เพิ่มหมายเหตุออเดอร์ก่อนพิมพ์',
    subtitle: 'ตัวเลือกเสริม (เว้นว่างไว้ได้)',
    placeholder: 'เช่น 2 กล่อง จ่ายแล้ว / เก็บเงินปลายทาง 150 บาท',
    quickTags: ['จ่ายเงินแล้ว', 'เก็บเงินสด', 'ไม่รับช้อนส้อม', 'ฝากไว้หน้าบ้าน'],
    printNowBtn: 'สั่งพิมพ์เลย',
    printWithoutNoteBtn: 'พิมพ์แบบไม่มีหมายเหตุ',
    cancelBtn: 'ยกเลิก',
  },

  slipPreview: {
    title: 'ตัวอย่างใบปะหน้าที่จะพิมพ์จริง',
    paperLabel: (width: number) => `กระดาษ ${width} มม.`,
    orderNoteSample: 'หมายเหตุออเดอร์ (ถ้ามี)',
    noShopName: 'ใบส่งอาหาร',
  },

  printFlow: {
    successToast: (name: string) => `ส่งพิมพ์ที่อยู่ของ "${name}" เรียบร้อย`,
    testSuccessToast: 'ส่งพิมพ์ทดสอบเรียบร้อยแล้ว',
    fallbackTitle: 'ไม่สามารถพิมพ์ผ่าน Bluetooth ได้',
    unsupportedReason: 'อุปกรณ์หรือเบราว์เซอร์นี้ (เช่น iPhone/Safari หรือ Firefox) ไม่รองรับ Web Bluetooth API สำหรับเครื่องพิมพ์ กรุณาใช้ Chrome บน Android / Windows / Mac หรือเลือกพิมพ์ผ่านวิธีสำรองด้านล่าง',
    noPrinterReason: 'ยังไม่ได้เชื่อมต่อเครื่องพิมพ์ความร้อนบลูทูธ คุณสามารถเชื่อมต่อเครื่องพิมพ์ หรือเลือกพิมพ์/บันทึกเป็นรูปภาพแทนได้',
    bleErrorReason: 'การเชื่อมต่อหรือส่งข้อมูลไปยังเครื่องพิมพ์บลูทูธขัดข้อง กรุณาตรวจสอบว่าเปิดเครื่องพิมพ์แล้ว และอยู่ใกล้โทรศัพท์',
    retryConnectBtn: 'เชื่อมต่อเครื่องพิมพ์อีกครั้ง',
    systemPrintBtn: 'พิมพ์ผ่านระบบ / PDF',
    shareImageBtn: 'แชร์ / บันทึกเป็นรูปภาพ (PNG)',
    closeBtn: 'ปิด',
    imageSavedToast: 'บันทึกรูปภาพใบปะหน้าแล้ว',
  },

  settings: {
    title: 'ตั้งค่าเครื่องพิมพ์และข้อมูล',
    printerSection: 'เครื่องพิมพ์ความร้อนบลูทูธ (BLE)',
    printerConnectBtn: 'เลือก / เชื่อมต่อเครื่องพิมพ์บลูทูธ',
    printerDisconnectBtn: 'ตัดการเชื่อมต่อ',
    printerTestBtn: 'ทดสอบพิมพ์ (Test Print)',
    rememberedDevice: (name: string) => `เครื่องพิมพ์ที่จำไว้: ${name}`,
    bleNote: 'รองรับเครื่องพิมพ์ความร้อน BLE (เช่น Xprinter, PeriPage, Gprinter, HPRT) พิมพ์ภาษาไทยเป็นภาพความคมชัดสูง',
    bleTuningTitle: 'ปรับขนาดชุดข้อมูลส่งพิมพ์ BLE และระบบปลุกเครื่องพิมพ์',
    bleChunkLabel: 'ขนาดชุดข้อมูลต่อครั้ง (Chunk Size)',
    bleChunkAuto: 'อัตโนมัติ (แนะนำ)',
    bleChunkActive: (bytes: number) => `ขนาดที่ใช้งานจริงตอนนี้: ${bytes} ไบต์`,
    bleChunkHint: 'หากพิมพ์ขาดหรือตัวอักษรเพี้ยน ระบบจะลดขนาดชุดข้อมูลให้อัตโนมัติ หรือเลือก 20–64 ไบต์ได้เอง',
    bleDelayLabel: 'ช่วงพักระหว่างชุดข้อมูล (Delay)',
    bleDelayFast: '10 ms (ไว)',
    bleDelayNormal: '18 ms (มาตรฐาน)',
    bleDelaySafe: '30 ms (เสถียร)',
    bleKeepAwakeLabel: 'ปลุกและเชื่อมต่อเครื่องพิมพ์ที่จับคู่ไว้ใหม่อัตโนมัติหากเข้าโหมดพักระหว่างบิล',
    bleKeepAwakeHint: 'ส่งสัญญาณปลุกแบบไม่กินกระดาษเป็นระยะ และต่อกลับอัตโนมัติก่อนสั่งพิมพ์เมื่อเครื่องพิมพ์หลับ',

    slipSection: 'รูปแบบใบปะหน้าและร้านค้า',
    shopNameLabel: 'ชื่อร้าน (หัวใบปะหน้า — เว้นว่างได้)',
    shopNamePlaceholder: 'เช่น ครัวบ้านแม่ / ตามสั่งหน้าหมู่บ้าน',
    paperWidthLabel: 'ขนาดหน้ากระดาษ',
    paper58: '58 มม. (ขนาดเล็ก)',
    paper80: '80 มม. (ขนาดใหญ่)',
    fontScaleLabel: 'ขนาดตัวอักษร',
    fontSmall: 'กะทัดรัด',
    fontNormal: 'มาตรฐาน (แนะนำ)',
    fontLarge: 'ใหญ่พิเศษ',
    fontExtraLarge: 'ใหญ่มาก',
    printPhoneLabel: 'แสดงเบอร์โทรศัพท์ลูกค้าบนใบปะหน้า',
    printNoteLabel: 'แสดงหมายเหตุประจำของลูกค้าบนใบปะหน้า',
    autoCutLabel: 'สั่งตัดกระดาษอัตโนมัติหลังพิมพ์ (สำหรับรุ่นที่รองรับ)',

    appearanceSection: 'การแสดงผล',
    darkModeLabel: 'โหมดกลางคืน (Dark Mode)',

    backupSection: 'สำรองและกู้คืนข้อมูล (Backup & Restore)',
    lastBackupLabel: (dateStr: string) => `สำรองข้อมูลล่าสุด: ${dateStr}`,
    neverBackedUp: 'ยังไม่เคยสำรองข้อมูล',
    exportJsonBtn: 'สำรองข้อมูล (.JSON)',
    exportCsvBtn: 'ส่งออก Excel (.CSV)',
    importBtn: 'นำเข้าข้อมูล (.JSON / .CSV)',
    storagePersistActive: 'เบราว์เซอร์ล็อกพื้นที่เก็บข้อมูลถาวรแล้ว (ลดโอกาสข้อมูลหาย)',
    storagePersistInactive: 'ข้อมูลเก็บใน IndexedDB บนเครื่องนี้เท่านั้น',

    restoreModalTitle: 'ตรวจสอบข้อมูลก่อนนำเข้า',
    restoreSummary: (total: number, added: number, updated: number, skipped: number) =>
      `พบข้อมูลในไฟล์ ${total.toLocaleString()} รายการ (เพิ่มใหม่ ${added.toLocaleString()}, อัปเดต ${updated.toLocaleString()}, ข้าม ${skipped.toLocaleString()})`,
    restoreModeMerge: 'รวมกับข้อมูลเดิม (เพิ่มรายใหม่และอัปเดตรายที่ซ้ำ)',
    restoreModeReplace: 'ล้างข้อมูลเดิมทั้งหมดแล้วแทนที่ด้วยไฟล์นี้',
    restoreConfirmBtn: 'ยืนยันนำเข้าข้อมูล',
    restoreSuccessToast: (count: number) => `นำเข้าข้อมูล ${count.toLocaleString()} รายการเรียบร้อย`,
    restoreInvalidFile: 'รูปแบบไฟล์ไม่ถูกต้อง กรุณาเลือกไฟล์ .json หรือ .csv ที่ส่งออกจากแอปนี้',
  },

  time: {
    justNow: 'เมื่อสักครู่',
    minutesAgo: (m: number) => `${m} นาทีที่แล้ว`,
    hoursAgo: (h: number) => `${h} ชม. ที่แล้ว`,
    daysAgo: (d: number) => `${d} วันที่แล้ว`,
  },

  grabFood: {
    title: 'GrabFood',
    subtitle: 'พิมพ์ใบเลขออเดอร์',
    prefix: 'GF-',
    placeholder: 'เลข order',
    printBtn: 'พิมพ์',
    clearBtn: 'ลบ',
    emptyOrderToast: 'กรุณาใส่เลขที่ออเดอร์ก่อนสั่งพิมพ์',
    printedToast: (code: string) => `ส่งพิมพ์ใบออเดอร์ ${code} เรียบร้อย`,
    lastPrintedLabel: (code: string) => `พิมพ์ล่าสุด: ${code}`,
  },

  keypad: {
    ariaLabel: 'แป้นพิมพ์ตัวเลขถาวร',
    targetSearch: 'ค้นหาที่อยู่',
    targetGrab: 'เลข GF-',
    thaiKeyboard: 'ก-ฮ',
    numKeyboard: '123',
    backspace: 'ลบทีละตัว',
    clear: 'ล้าง',
    printGrab: 'พิมพ์ GF-',
    switchToGrab: 'ไป GF-',
  },
} as const;

export type TranslationDict = typeof th;
