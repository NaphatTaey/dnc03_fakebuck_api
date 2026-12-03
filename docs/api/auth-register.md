# Register

สมัครสมาชิกใหม่ด้วยอีเมลและรหัสผ่าน

| | |
|---|---|
| **Method** | `POST` |
| **Path** | `/auth/register` |
| **Content-Type** | `application/json` |
| **Auth** | ไม่ต้องใช้ |
| **Rate limit** | 5 ครั้งต่อนาทีต่อ IP (นับทุก request รวมที่ไม่ผ่าน validation) เกินแล้วได้ [`429`](#429-too-many-requests-too_many_requests) |
| **Status** | ✅ ใช้งานได้ (อัปเดต 2026-12-03) |

รหัสผ่านถูก hash ด้วย argon2id ก่อนบันทึก ระบบไม่เก็บรหัสผ่านจริงและไม่ส่ง hash กลับใน response

## Request body

| Field | Type | Required | กติกา |
|---|---|---|---|
| `email` | string | ใช่ | ต้องเป็นอีเมลที่ถูกรูปแบบ ยาวไม่เกิน 254 ตัวอักษร ระบบตัดช่องว่างหัวท้ายและแปลงเป็นตัวพิมพ์เล็กก่อนตรวจและบันทึก |
| `password` | string | ใช่ | ยาว 8–128 ตัวอักษร ต้องมีตัวพิมพ์ใหญ่ ตัวพิมพ์เล็ก และตัวเลขอย่างน้อยอย่างละ 1 ตัว ห้ามมีช่องว่างและ control character |
| `displayName` | string | ไม่ | ยาว 1–100 ตัวอักษร (หลังตัดช่องว่างหัวท้าย) ห้ามมี control character เช่น `\n`, `\t`, `\u0000` ห้ามส่ง `null` ถ้าไม่ใส่ให้ละ key ไปเลย |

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
    "id": "01a230aa-d9fb-764e-a4c2-bbca80722059",
    "email": "taey@example.com",
    "displayName": "Taey",
    "bio": null,
    "profileImageUrl": null,
    "coverImageUrl": null,
    "createdAt": "2026-12-01T08:13:53.019Z",
    "updatedAt": "2026-12-01T08:13:53.019Z"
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
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": []
  }
}
```

| Field | Type | หมายเหตุ |
|---|---|---|
| `error.code` | string | ค่าคงที่ ใช้เขียน logic ฝั่ง client ได้ |
| `error.message` | string | ข้อความสำหรับคนอ่าน อาจเปลี่ยนได้ อย่าใช้เขียน logic |
| `error.details` | array | มีเฉพาะบาง error (ตอนนี้คือ `VALIDATION_ERROR`) ถ้าไม่มีจะไม่ส่ง key นี้มา |

### 400 Bad Request: `VALIDATION_ERROR`

body ไม่ผ่าน validation `details` มีหนึ่งรายการต่อหนึ่งปัญหา

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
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
| รหัสผ่านมี control character (เช่น `\u0000`) | `password` | `invalid_format` | `Password must not contain control characters` |
| รหัสผ่านขาดตัวพิมพ์ใหญ่/เล็ก/ตัวเลข หรือมีช่องว่าง | `password` | `invalid_format` | `Password must contain an uppercase letter, a lowercase letter and a number, with no spaces` |
| `displayName` ไม่ใช่ string (รวม `null`) | `displayName` | `invalid_type` | `Display name must be a string` |
| `displayName` ว่างหลังตัดช่องว่าง | `displayName` | `too_small` | `Display name must not be empty` |
| `displayName` ยาวกว่า 100 | `displayName` | `too_big` | `Display name must be at most 100 characters` |
| `displayName` มี control character (เช่น `\n`, `\u0000`) | `displayName` | `invalid_format` | `Display name must not contain control characters` |
| ส่ง field ที่ไม่รู้จัก | ชื่อ field นั้น | `unrecognized_keys` | `Unrecognized key: "<ชื่อ field>"` |

### 400 Bad Request: `INVALID_JSON`

body ไม่ใช่ JSON ที่ถูกต้อง

```json
{
  "error": {
    "code": "INVALID_JSON",
    "message": "Request body is not valid JSON"
  }
}
```

### 413 Payload Too Large: `PAYLOAD_TOO_LARGE`

body ใหญ่เกิน 100 kB

```json
{
  "error": {
    "code": "PAYLOAD_TOO_LARGE",
    "message": "request entity too large"
  }
}
```

### 409 Conflict: `EMAIL_ALREADY_EXISTS`

อีเมลนี้สมัครไว้แล้ว (เทียบแบบไม่สนตัวพิมพ์เล็ก/ใหญ่ เพราะระบบแปลงเป็นตัวพิมพ์เล็กก่อน)

```json
{
  "error": {
    "code": "EMAIL_ALREADY_EXISTS",
    "message": "Email is already registered"
  }
}
```

### 429 Too Many Requests: `TOO_MANY_REQUESTS`

ส่งเกิน 5 ครั้งใน 1 นาทีจาก IP เดียวกัน มี header `Retry-After` บอกจำนวนวินาทีที่ต้องรอ

```json
{
  "error": {
    "code": "TOO_MANY_REQUESTS",
    "message": "Too many requests, please try again later"
  }
}
```

### 500 Internal Server Error: `INTERNAL_SERVER_ERROR`

ข้อผิดพลาดที่ไม่คาดไว้ เช่น ต่อฐานข้อมูลไม่ได้ ไม่มีรายละเอียดภายในส่งออกมา (ดูได้จาก log ฝั่ง server)

```json
{
  "error": {
    "code": "INTERNAL_SERVER_ERROR",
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
