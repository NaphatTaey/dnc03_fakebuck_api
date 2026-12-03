# Login

เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน สำเร็จแล้วได้ access token (JWT) สำหรับเรียก endpoint ที่ต้อง login

| | |
|---|---|
| **Method** | `POST` |
| **Path** | `/auth/login` |
| **Content-Type** | `application/json` |
| **Auth** | ไม่ต้องใช้ |
| **Rate limit** | 5 ครั้งต่อนาทีต่อ IP และ 5 ครั้งต่อ 15 นาทีต่ออีเมล (นับทุก request รวมที่ไม่ผ่าน validation) เกินแล้วได้ [`429`](#429-too-many-requests-too_many_requests) |
| **Status** | ✅ ใช้งานได้ (อัปเดต 2026-12-03) |

- ระบบตรวจรหัสผ่านกับ hash argon2id ที่เก็บไว้ ถ้าอีเมลไม่มีในระบบหรือรหัสผ่านผิด จะได้ error เดียวกัน (`401 INVALID_CREDENTIALS`) เพื่อไม่ให้ใช้ endpoint นี้เช็กได้ว่าอีเมลไหนมีบัญชี
- login สำเร็จได้ access token ดูวิธีใช้และอายุที่ [Access token](#access-token)
- ถ้า hash ที่เก็บไว้สร้างด้วยพารามิเตอร์ argon2 ที่เก่ากว่าปัจจุบัน ระบบจะ hash ใหม่และบันทึกทับตอน login สำเร็จ

## Request body

| Field | Type | Required | กติกา |
|---|---|---|---|
| `email` | string | ใช่ | ต้องเป็นอีเมลที่ถูกรูปแบบ ยาวไม่เกิน 254 ตัวอักษร ระบบตัดช่องว่างหัวท้ายและแปลงเป็นตัวพิมพ์เล็กก่อนค้นหา (เหมือนตอนสมัคร) |
| `password` | string | ใช่ | ยาว 1–128 ตัวอักษร ห้ามมี control character ไม่ตรวจกฎความซับซ้อน (ตัวพิมพ์ใหญ่/เล็ก/ตัวเลข) เพราะเป็นงานของตอนสมัคร |

body ต้องเป็น JSON object และห้ามส่ง field อื่นนอกจากนี้ ถ้าส่งมาจะได้ `400`

```json
{
  "email": "taey@example.com",
  "password": "Supersecret1"
}
```

## Responses

### 200 OK

login สำเร็จ ได้ access token ใน key `data`

```json
{
  "data": {
    "accessToken": "<access-token>"
  }
}
```

| Field | Type | หมายเหตุ |
|---|---|---|
| `data.accessToken` | string (JWT, HS256) | ส่งใน header `Authorization: Bearer <access-token>` ของ request ที่ต้อง login |

ถ้าต้องการข้อมูลผู้ใช้ เรียก [`GET /auth/me`](auth-me.md) ด้วย token นี้

## Error responses

ทุก error ตอบในรูปแบบเดียวกัน:

```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password"
  }
}
```

| Field | Type | หมายเหตุ |
|---|---|---|
| `error.code` | string | ค่าคงที่ ใช้เขียน logic ฝั่ง client ได้ |
| `error.message` | string | ข้อความสำหรับคนอ่าน อาจเปลี่ยนได้ อย่าใช้เขียน logic |
| `error.details` | array | มีเฉพาะบาง error (ตอนนี้คือ `VALIDATION_ERROR`) ถ้าไม่มีจะไม่ส่ง key นี้มา |

### 400 Bad Request: `VALIDATION_ERROR`

body ไม่ผ่าน validation `details` มีหนึ่งรายการต่อหนึ่งปัญหา รูปแบบของ `details` เหมือน [Register](auth-register.md#400-bad-request-validation_error)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      { "field": "email", "rule": "invalid_format", "message": "Email must be a valid email address" },
      { "field": "password", "rule": "invalid_type", "message": "Password is required" }
    ]
  }
}
```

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
| `password` เป็นสตริงว่าง | `password` | `too_small` | `Password must not be empty` |
| รหัสผ่านยาวกว่า 128 | `password` | `too_big` | `Password must be at most 128 characters` |
| รหัสผ่านมี control character (เช่น `\u0000`) | `password` | `invalid_format` | `Password must not contain control characters` |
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

### 401 Unauthorized: `INVALID_CREDENTIALS`

ไม่มีบัญชีของอีเมลนี้ หรือรหัสผ่านไม่ถูกต้อง ทั้งสองกรณีได้ response เดียวกันและใช้เวลาใกล้เคียงกัน (ถ้าไม่เจออีเมล ระบบยังตรวจรหัสผ่านกับ hash หลอก) เพื่อไม่ให้แยกออกได้ว่าอีเมลไหนมีบัญชี

```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password"
  }
}
```

### 429 Too Many Requests: `TOO_MANY_REQUESTS`

เกิน limit ข้อใดข้อหนึ่ง ช่วยกันการเดารหัสผ่าน

| Limit | Header บอกวินาทีที่ต้องรอ |
|---|---|
| 5 ครั้งต่อนาทีจาก IP เดียวกัน | `Retry-After` |
| 5 ครั้งต่อ 15 นาทีต่ออีเมล ไม่ว่าจะมาจากกี่ IP (นับ login ที่สำเร็จด้วย) | `Retry-After-account` |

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

## Access token

| | |
|---|---|
| รูปแบบ | JWT เซ็นด้วย HS256 `sub` คือ id ของผู้ใช้ |
| วิธีส่ง | header `Authorization: Bearer <access-token>` |
| อายุ | ตอนนี้ 1 ชั่วโมงนับจากออก (env `JWT_EXPIRES_IN_SECONDS`) อาจเปลี่ยนได้ อย่า hard-code ฝั่ง client ให้อ่านจาก claim `exp` (Unix timestamp หน่วยวินาที) |
| หมดอายุแล้ว | ยังไม่มี refresh token ต้อง login ใหม่ |
| ออกจากระบบ | ไม่มี endpoint: client ลบ token ที่เก็บไว้ทิ้ง token ยังใช้ได้จนหมดอายุ เพราะ API ไม่เก็บ session |
| ดูผู้ใช้ปัจจุบัน | [`GET /auth/me`](auth-me.md) |

## ตัวอย่าง

```bash
# login แล้วเก็บ token
TOKEN=$(curl -s -X POST http://localhost:8000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"taey@example.com","password":"Supersecret1"}' | jq -r .data.accessToken)

# เรียก endpoint ที่ต้อง login ด้วย token นั้น
curl http://localhost:8000/auth/me -H "Authorization: Bearer $TOKEN"
```
