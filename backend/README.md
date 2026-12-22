# Chat UI Backend

Backend starter for the supplied React/Vite Chat UI. Stack: Node.js, Express, PostgreSQL, Sequelize, Socket.IO, JWT, bcrypt and Multer.

## Setup
1. Install Node.js (LTS) and PostgreSQL.
2. Create an empty database named `chat_app`.
3. Copy `.env.example` to `.env` and set your PostgreSQL password and a long random `JWT_SECRET`.
4. Run `npm install`.
5. Run `npm run dev`.
6. Check `http://localhost:5000/api/health`.

The development server synchronizes Sequelize models automatically. This is convenient for local learning, not a production migration strategy. Back up data before changing models.

## REST API
Public:
- `POST /api/auth/register` `{ name, username, email, password }`
- `POST /api/auth/login` `{ email, password }`
- `GET /api/health`

Authenticated (send `Authorization: Bearer <token>`):
- `GET /api/auth/me`, `POST /api/auth/logout`
- `GET /api/users?q=...`, `PATCH /api/users/me`
- `POST /api/users/:userId/block`, `DELETE /api/users/:userId/block`
- `GET /api/conversations?archived=true|false`
- `POST /api/conversations/direct` `{ userId }`
- `POST /api/conversations/groups` `{ title, description, memberIds: [] }`
- `PATCH /api/conversations/:id/settings` `{ isPinned, isMuted, archived, clear }`
- `POST /api/conversations/:id/members` `{ memberIds: [] }`
- `GET /api/conversations/:conversationId/messages?limit=30&before=<ISO date>`
- `POST /api/conversations/:conversationId/messages` JSON `{ content, replyToId? }` or multipart form field `file` plus optional `content`
- `POST /api/conversations/:conversationId/read`
- `PATCH /api/messages/:messageId` `{ content }`
- `DELETE /api/messages/:messageId`
- `POST /api/messages/:messageId/reactions` `{ emoji }`
- `POST /api/messages/:messageId/forward` `{ conversationId }`
- `GET /api/messages/search?q=...`

## Socket.IO
Connect with `io(API_URL, { auth: { token } })`.
Client events:
- `conversation:join` with conversation ID (optional acknowledgement callback)
- `conversation:leave` with conversation ID
- `typing:start` with `{ conversationId }`
- `typing:stop` with `{ conversationId }`

Server events:
- `presence:changed`
- `typing:changed`
- `message:new`
- `message:updated`
- `message:deleted`
- `message:reaction`
- `conversation:read`

## Important implementation notes
- JWT logout is client-side token removal in this starter. Add token revocation/refresh-token storage for stronger session management.
- Local disk uploads are for development. Use private object storage and signed URLs for production.
- Push notifications, calls, end-to-end encryption, voice recording, scheduled/disappearing messages, and full moderation/report workflows need additional modules/services and are not implemented in this initial backend package.
- Message delivered/read receipts are represented in the database; production-grade delivery semantics and per-device receipts need further work.
- Do not expose this development server to the public internet without additional validation, authorization tests, secure storage, migrations, and deployment hardening.
