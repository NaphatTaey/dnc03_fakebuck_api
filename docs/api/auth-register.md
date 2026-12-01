# Register

สมัครสมาชิกใหม่ด้วยอีเมลและรหัสผ่าน

| | |
|---|---|
| **Method** | `POST` |
| **Path** | `/auth/register` |
| **Content-Type** | `application/json` |
| **Auth** | ไม่ต้องใช้ |

> **สถานะ:** ยังเปิดใช้งานไม่ได้ เพราะยังไม่ได้เลือกวิธี hash รหัสผ่าน
> ตอนนี้ request ที่ผ่าน validation จะได้ `501 Not Implemented` เสมอ
> (ดู [501](#501-not-implemented))

## Request body

| Field | Type | Required | กติกา |
|---|---|---|---|
| `email` | string | ใช่ | ต้องเป็นอีเมลที่ถูกรูปแบบ ยาวไม่เกิน 254 ตัวอักษร ระบบตัดช่องว่างหัวท้ายและแปลงเป็นตัวพิมพ์เล็กก่อนตรวจและบันทึก |
| `password` | string | ใช่ | ยาว 8–128 ตัวอักษร ต้องมีตัวพิมพ์ใหญ่ ตัวพิมพ์เล็ก และตัวเลขอย่างน้อยอย่างละ 1 ตัว และห้ามมีช่องว่าง |
| `displayName` | string | ไม่ | ยาว 1–100 ตัวอักษร (หลังตัดช่องว่างหัวท้าย) ห้ามส่ง `null` ถ้าไม่ใส่ให้ละ key ไปเลย |

body ต้องเป็น JSON object และห้ามส่ง field อื่นนอกจากนี้ ถ้าส่งมาจะได้ `400`

```json
{
  "email": "taey@example.com",
  "password": "Supersecret1",
  "displayName": "Taey"
}
```

## Responses

### 201 Created

สมัครสำเร็จ ได้ข้อมูลผู้ใช้กลับมาใน key `data` (ไม่มีรหัสผ่านหรือ hash)

```json
{
  "data": {
    "id": "0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b",
    "email": "taey@example.com",
    "displayName": "Taey",
    "bio": null,
    "profileImageUrl": null,
    "coverImageUrl": null,
    "createdAt": "2026-12-01T05:30:00.000Z",
    "updatedAt": "2026-12-01T05:30:00.000Z"
  }
}
```

| Field | Type | หมายเหตุ |
|---|---|---|
| `data.id` | string | UUID v7 |
| `data.email` | string | ตัวพิมพ์เล็กเสมอ |
| `data.displayName` | string \| null | `null` ถ้าไม่ได้ส่งมา |
| `data.bio` | string \| null | ตอนสมัครเป็น `null` เสมอ |
| `data.profileImageUrl` | string \| null | ตอนสมัครเป็น `null` เสมอ |
| `data.coverImageUrl` | string \| null | ตอนสมัครเป็น `null` เสมอ |
| `data.createdAt` | string | ISO 8601 (UTC) |
| `data.updatedAt` | string | ISO 8601 (UTC) |

## Error responses

ทุก error ตอบในรูปแบบเดียวกัน:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Request validation failed",
    "details": []
  }
}
```

| Field | Type | หมายเหตุ |
|---|---|---|
| `error.code` | string | ค่าคงที่ ใช้เขียน logic ฝั่ง client ได้ |
| `error.message` | string | ข้อความสำหรับคนอ่าน อาจเปลี่ยนได้ อย่าใช้เขียน logic |
| `error.details` | array | มีเฉพาะบาง error (ตอนนี้คือ `VALIDATION_FAILED`) ถ้าไม่มีจะไม่ส่ง key นี้มา |

### 400 Bad Request: `VALIDATION_FAILED`

body ไม่ผ่าน validation `details` มีหนึ่งรายการต่อหนึ่งปัญหา

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Request validation failed",
    "details": [
      { "field": "email", "rule": "invalid_format", "message": "Email must be a valid email address" },
      { "field": "password", "rule": "too_small", "message": "Password must be at least 8 characters" },
      { "field": "role", "rule": "unrecognized_keys", "message": "Unrecognized key: \"role\"" }
    ]
  }
}
```

| Field | หมายเหตุ |
|---|---|
| `field` | path ของ field ต่อด้วยจุด เช่น `email` หรือ `address.city` เป็น `""` ถ้าปัญหาอยู่ที่ตัว body เอง |
| `rule` | กฎที่ไม่ผ่าน ใช้แปลข้อความหรือแสดงใต้ช่องกรอก |
| `message` | ข้อความภาษาอังกฤษที่อ่านเข้าใจได้ แสดงให้ผู้ใช้ได้เลย |

field เดียวอาจมีหลายรายการ เช่น รหัสผ่าน `"abc def"` ได้ทั้ง `too_small` และ `invalid_format`

กรณีที่อาจเจอใน endpoint นี้:

| สาเหตุ | `field` | `rule` | `message` |
|---|---|---|---|
| ไม่ส่ง body หรือไม่ได้ส่งเป็น `application/json` | `""` | `invalid_type` | `Request body is required and must be sent as application/json` |
| body ไม่ใช่ object (เช่น `[]`) | `""` | `invalid_type` | `Request body must be a JSON object` |
| ไม่ส่ง `email` | `email` | `invalid_type` | `Email is required` |
| `email` ไม่ใช่ string | `email` | `invalid_type` | `Email must be a string` |
| อีเมลผิดรูปแบบ | `email` | `invalid_format` | `Email must be a valid email address` |
| อีเมลยาวกว่า 254 | `email` | `too_big` | `Email must be at most 254 characters` |
| ไม่ส่ง `password` | `password` | `invalid_type` | `Password is required` |
| `password` ไม่ใช่ string | `password` | `invalid_type` | `Password must be a string` |
| รหัสผ่านสั้นกว่า 8 | `password` | `too_small` | `Password must be at least 8 characters` |
| รหัสผ่านยาวกว่า 128 | `password` | `too_big` | `Password must be at most 128 characters` |
| รหัสผ่านขาดตัวพิมพ์ใหญ่/เล็ก/ตัวเลข หรือมีช่องว่าง | `password` | `invalid_format` | `Password must contain an uppercase letter, a lowercase letter and a number, with no spaces` |
| `displayName` ไม่ใช่ string (รวม `null`) | `displayName` | `invalid_type` | `Display name must be a string` |
| `displayName` ว่างหลังตัดช่องว่าง | `displayName` | `too_small` | `Display name must not be empty` |
| `displayName` ยาวกว่า 100 | `displayName` | `too_big` | `Display name must be at most 100 characters` |
| ส่ง field ที่ไม่รู้จัก | ชื่อ field นั้น | `unrecognized_keys` | `Unrecognized key: "<ชื่อ field>"` |

### 400 Bad Request: `BAD_REQUEST`

body ไม่ใช่ JSON ที่ถูกต้อง

```json
{
  "error": {
    "code": "BAD_REQUEST",
    "message": "Unexpected end of JSON input"
  }
}
```

### 409 Conflict: `EMAIL_ALREADY_REGISTERED`

อีเมลนี้สมัครไว้แล้ว (เทียบแบบไม่สนตัวพิมพ์เล็ก/ใหญ่ เพราะระบบแปลงเป็นตัวพิมพ์เล็กก่อน)

```json
{
  "error": {
    "code": "EMAIL_ALREADY_REGISTERED",
    "message": "Email is already registered"
  }
}
```

### 501 Not Implemented: `NOT_IMPLEMENTED`

ชั่วคราว: ระบบยังไม่ได้ตั้งค่าการ hash รหัสผ่าน จึงยังไม่บันทึกผู้ใช้ จะเอาออกเมื่อเลือกวิธี hash แล้ว

```json
{
  "error": {
    "code": "NOT_IMPLEMENTED",
    "message": "Password hashing is not set up yet"
  }
}
```

### 500 Internal Server Error: `INTERNAL_ERROR`

ข้อผิดพลาดที่ไม่คาดไว้ เช่น ต่อฐานข้อมูลไม่ได้ ไม่มีรายละเอียดภายในส่งออกมา (ดูได้จาก log ฝั่ง server)

```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Internal server error"
  }
}
```

## ตัวอย่าง

```bash
curl -X POST http://localhost:8000/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"taey@example.com","password":"Supersecret1","displayName":"Taey"}'
```
