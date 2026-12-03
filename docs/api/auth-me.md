# Me

ข้อมูลของผู้ใช้ที่ login อยู่ ใช้เช็กว่า access token ยังใช้ได้ไหม เช่น ตอนเปิดเว็บ

| | |
|---|---|
| **Method** | `GET` |
| **Path** | `/auth/me` |
| **Auth** | ต้องใช้ access token จาก [Login](auth-login.md) ใน header `Authorization: Bearer <access-token>` (คำว่า `Bearer` ไม่สนตัวพิมพ์เล็กใหญ่) |
| **Status** | ✅ ใช้งานได้ (อัปเดต 2026-12-03) |

## Responses

### 200 OK

```json
{
  "data": {
    "id": "01a23102-9229-7678-8671-408c89c03227",
    "email": "taey@example.com",
    "displayName": "Taey",
    "bio": null,
    "profileImageUrl": null,
    "coverImageUrl": null,
    "createdAt": "2026-12-01T09:49:41.000Z",
    "updatedAt": "2026-12-01T09:49:41.000Z"
  }
}
```

`data` มี field เดียวกับ `data` ของ [Register](auth-register.md#201-created)

response มี header `Cache-Control: no-store` เพราะเป็นข้อมูลส่วนตัว ห้าม browser และ proxy เก็บ cache

## Error responses

รูปแบบ error เหมือน [Register](auth-register.md#error-responses)

### 401 Unauthorized: `UNAUTHENTICATED`

ยืนยันตัวตนไม่ได้ ทุกกรณีใช้ `code` เดียวกัน เพราะ client ต้องทำเหมือนกันคือลบ token แล้วให้ login ใหม่ `message` ต่างกันเพื่อช่วย debug เท่านั้น อย่าใช้เขียน logic response มี header `WWW-Authenticate: Bearer` ([RFC 6750](https://www.rfc-editor.org/rfc/rfc6750#section-3))

| สาเหตุ | `message` |
|---|---|
| ไม่ส่ง header `Authorization` หรือ scheme ไม่ใช่ `Bearer` | `Access token is missing` |
| token ผิดรูปแบบ ลายเซ็นไม่ถูก ใช้ algorithm อื่นที่ไม่ใช่ HS256 หรือหมดอายุ | `Access token is invalid or expired` |
| token ถูกต้องแต่บัญชีถูกลบไปแล้ว | `Access token is invalid or expired` |

```json
{
  "error": {
    "code": "UNAUTHENTICATED",
    "message": "Access token is invalid or expired"
  }
}
```

### 500 Internal Server Error: `INTERNAL_SERVER_ERROR`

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
curl http://localhost:8000/auth/me -H "Authorization: Bearer $TOKEN"
```
