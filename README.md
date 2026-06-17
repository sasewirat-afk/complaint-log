# Complaint Log – LINE LIFF App

ระบบบันทึก Complaint ของลูกค้าผ่าน LINE LIFF เก็บข้อมูลลง Google Sheet
ไม่ต้องเช่า server มีแค่ Google Sheet + Apps Script + GitHub Pages (ฟรีทั้งหมด)

ไฟล์ในโปรเจกต์:
- `Code.gs` – Google Apps Script (Backend API + Drive Upload)
- `index.html` – LIFF Web App (ฟอร์ม + หน้าดู Log + ปุ่ม Share เป็น PNG)
- `README.md` – คู่มือ setup (ไฟล์นี้)

---

## ขั้นตอน Setup (ทำตามลำดับ ใช้เวลาประมาณ 20-30 นาที)

### Step 1 — สร้าง Google Sheet

1. ไปที่ https://sheets.google.com → สร้าง spreadsheet ใหม่
2. ตั้งชื่อไฟล์ เช่น `Complaint Log`
3. ยังไม่ต้องสร้าง sheet เอง — script จะสร้างให้

### Step 2 — ติดตั้ง Apps Script

1. ใน Google Sheet ที่เพิ่งสร้าง → เมนู **Extensions → Apps Script**
2. ลบ code เดิมทั้งหมด แล้ว paste เนื้อหาจากไฟล์ `Code.gs` ลงไป
3. กดบันทึก (ไอคอน disk) ตั้งชื่อโปรเจกต์ เช่น `Complaint Log API`
4. ที่แถบเครื่องมือด้านบน เลือกฟังก์ชัน **`setupSheets`** แล้วกด **Run**
   - ครั้งแรกจะมี popup ขออนุญาต — กด **Review permissions** → เลือกบัญชี Google → **Advanced** → **Go to (project name)** → **Allow**
   - เสร็จแล้วจะมี alert ขึ้นว่า `Setup completed`
5. กลับไปดูที่ Google Sheet — จะเห็น 4 sheets ที่สร้างให้:
   - `ComplaintLog` (เก็บข้อมูล complaint)
   - `Sales` (รายชื่อ Sale)
   - `ComplaintTypes` (ประเภท complaint)
   - `Severities` (ระดับความรุนแรง)

> **แก้ไขรายชื่อได้ตลอด** — เพิ่ม/ลบใน sheet `Sales`, `ComplaintTypes`, `Severities` โดยตรง ไม่ต้องแก้ code

### Step 3 — Deploy Apps Script เป็น Web App

1. ใน Apps Script Editor กดปุ่ม **Deploy** → **New deployment** (มุมขวาบน)
2. กดไอคอนเฟือง ⚙ ข้างคำว่า "Select type" → เลือก **Web app**
3. ตั้งค่า:
   - **Description**: `Complaint Log v1`
   - **Execute as**: **Me (your email)**
   - **Who has access**: **Anyone**
4. กด **Deploy** → คัดลอก **Web app URL** (จะขึ้นต้นด้วย `https://script.google.com/macros/s/...../exec`)
5. เก็บ URL นี้ไว้ใช้ใน Step 5

> **สำคัญ** ถ้าแก้ code ภายหลัง ต้องกด **Deploy → Manage deployments → ดินสอแก้ → Version: New version → Deploy** เท่านั้น URL เดิมถึงจะได้ code ใหม่

### Step 4 — สร้าง LINE Login Channel + LIFF

1. ไปที่ https://developers.line.biz/console/ → ล็อกอินด้วยบัญชี LINE
2. สร้าง **Provider** ใหม่ (ถ้ายังไม่มี) เช่น ชื่อบริษัท
3. ใน Provider นั้น กด **Create a new channel** → เลือก **LINE Login**
4. กรอกข้อมูล:
   - **Channel name**: `Complaint Log`
   - **Channel description**: `บันทึก Complaint ลูกค้า`
   - **App types**: ติ๊ก **Web app**
   - **Email**, **Region** ตามจริง
5. เมื่อสร้างเสร็จ ไปที่แท็บ **LIFF** → **Add**
   - **LIFF app name**: `Complaint Log`
   - **Size**: **Full** (เต็มหน้า)
   - **Endpoint URL**: ใส่ URL ของหน้าเว็บที่จะ deploy ใน Step 5 (กลับมาอัปเดตทีหลังได้)
     - ถ้ายังไม่รู้ ใส่ชั่วคราวว่า `https://example.com` ก่อน
   - **Scopes**: ติ๊ก `profile` และ `openid`
   - **Bot link feature**: Off
6. กด **Add** → คัดลอก **LIFF ID** (รูปแบบ `1234567890-AbcDeFgH`)

### Step 5 — Deploy หน้าเว็บ LIFF (เลือก 1 ทาง)

#### Option A: GitHub Pages (ฟรี, ใช้ง่ายสุด)

1. สร้างบัญชี GitHub (ถ้ายังไม่มี) ที่ https://github.com
2. สร้าง repository ใหม่ ตั้งเป็น **Public** เช่น ชื่อ `complaint-log`
3. อัปโหลดไฟล์ `index.html` ขึ้น repository
4. ก่อน commit เปิดไฟล์ `index.html` แก้บล็อก `window.APP_CONFIG`:
   ```js
   window.APP_CONFIG = {
     LIFF_ID: "1234567890-AbcDeFgH",       // จาก Step 4
     API_URL: "https://script.google.com/macros/s/...../exec"  // จาก Step 3
   };
   ```
5. ไปที่ **Settings → Pages** → Source เลือก `main` branch / `root` → **Save**
6. รอ 1-2 นาที จะได้ URL หน้าเว็บ เช่น `https://yourname.github.io/complaint-log/`
7. กลับไป LINE Developers Console → LIFF app → แก้ **Endpoint URL** เป็น URL จากข้อ 6

#### Option B: Netlify Drop (ง่ายกว่า, ไม่ต้องใช้ GitHub)

1. เปิด `index.html` ในเครื่อง แก้ `window.APP_CONFIG` (เหมือนข้างบน)
2. ไปที่ https://app.netlify.com/drop
3. ลากไฟล์ `index.html` วางในกล่อง
4. จะได้ URL ทันที เช่น `https://random-name-1234.netlify.app`
5. นำ URL ไปใส่ใน LIFF Endpoint URL

### Step 6 — ทดสอบใช้งาน

1. คัดลอก **LIFF URL** จาก LINE Developers (รูปแบบ `https://liff.line.me/<LIFF_ID>`)
2. ส่ง URL นี้เข้าแชทตัวเองใน LINE แล้วเปิด
3. ครั้งแรกจะขออนุญาต — กดยอมรับ
4. ทดลองกรอกฟอร์มและกดบันทึก → กลับไปดูที่ Google Sheet จะเห็นข้อมูลใหม่ใน `ComplaintLog`

---

## วิธีใช้งานสำหรับพนักงาน

1. เปิดลิงก์ LIFF จาก LINE (ส่งลิงก์ให้พนักงานครั้งเดียว หรือฝัง Rich Menu ของ Official Account)
2. แท็บ **บันทึกใหม่** — กรอกฟอร์ม → กดบันทึก → ดูสรุป → กด **แชร์เป็นรูปภาพ** เพื่อส่งต่อใน LINE ได้ทันที
3. แท็บ **ดูทั้งหมด** — ดูประวัติ complaint ทั้งหมด ค้นหาตามหมายเลขงาน/ชื่อลูกค้า/Sale ได้

### ปุ่ม "แชร์เป็นรูปภาพ"
ระบบจะพยายามตามลำดับ:
1. ถ้าเปิดใน LINE → ใช้ **LINE Share Target Picker** เลือก chat ปลายทางใน LINE ได้เลย
2. ถ้าเปิดในเบราเซอร์ที่รองรับ Web Share → เปิด native share sheet (LINE/Messenger/Mail/...)
3. ถ้าไม่รองรับ → **ดาวน์โหลด PNG ลงเครื่อง** เพื่อให้ผู้ใช้ส่งต่อเองทางช่องทางใดก็ได้

---

## โครงสร้าง Google Sheet

### `ComplaintLog` (auto-create)
| Timestamp | หมายเลขงาน | ชื่อ Sale | วันที่รับงาน | กำหนดส่ง | ชื่อลูกค้า | เบอร์โทร | ประเภท | ความรุนแรง | รายละเอียด | ลิงก์รูป | LINE userId | LINE displayName |

### `Sales` — แก้ไขรายชื่อได้ตลอด
| ชื่อ Sale |
|----------|
| คุณ A |
| คุณ B |

### `ComplaintTypes` — แก้ไขประเภทได้ตลอด
| ประเภท Complaint |
|------------------|
| สินค้าเสียหาย |
| ส่งช้า |
| ผิดสเปก |

### `Severities` — ระดับความรุนแรง
| ความรุนแรง |
|-----------|
| น้อย |
| ปานกลาง |
| มาก |

---

## Troubleshooting

**ฟอร์ม dropdown ว่างเปล่า**
- เช็คว่า `API_URL` ใน `index.html` ใส่ถูกหรือยัง และ deploy เป็น Web App แล้ว
- ลองเปิด `API_URL?action=config` ในเบราเซอร์ — ควรเห็น JSON ของ sales/types/severities

**กดบันทึกแล้ว error**
- เช็คว่าตอน deploy Apps Script ตั้ง "Who has access" = **Anyone**
- ถ้าแก้ Apps Script แล้ว ต้อง **Deploy → Manage deployments → New version** ใหม่

**LIFF ไม่ขึ้นชื่อผู้บันทึก**
- ตอนสร้าง LIFF อย่าลืมติ๊ก scope `profile`
- ลองออกจาก LIFF แล้วเปิดใหม่ ระบบจะขอ login

**ปุ่ม Share ใน LINE ใช้ไม่ได้**
- LIFF Share Target Picker ต้องเปิดใน LINE จริงๆ ไม่ใช่เบราเซอร์ปกติ
- ถ้าเปิดในเบราเซอร์จะ fallback ไปเป็น download PNG อัตโนมัติ

**รูปภาพไม่อัปโหลด**
- เช็คโฟลเดอร์ `ComplaintLog_Images` ใน Google Drive ของบัญชีที่ deploy Apps Script
- รูปจะถูกตั้ง permission เป็น Anyone with link → view เพื่อให้แสดงใน sheet ได้

---

## สีที่ใช้ (Soft Slate)
- Background: `#F8FAFC`
- Card: `#FFFFFF`
- Border: `#E2E8F0`
- Text: `#0F172A`
- Muted: `#64748B`
- Accent: `#475569`

ถ้าต้องการเปลี่ยนสี — แก้ที่ `:root { --bg: ...; --accent: ...; }` ใน `index.html`
