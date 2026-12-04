## 1. 架构设计

```mermaid
flowchart TD
    subgraph "前端 React + Vite"
        A1["React 18 + TypeScript"]
        A2["React Router DOM"]
        A3["Zustand 状态管理"]
        A4["Tailwind CSS 样式"]
        A5["Recharts 图表"]
    end
    subgraph "后端 Express.js"
        B1["Express 4 + TypeScript"]
        B2["JWT 认证中间件"]
        B3["CSV 解析 (csv-parse)"]
        B4["路由控制器"]
    end
    subgraph "数据层"
        C1["SQLite 数据库 (better-sqlite3)"]
        C2["数据访问层 DAO"]
    end
    A1 --> A2
    A1 --> A3
    A1 --> A4
    A1 --> A5
    A1 -- "HTTP API" --> B1
    B1 --> B2
    B1 --> B3
    B1 --> B4
    B4 --> C2
    C2 --> C1
```

## 2. 技术说明

- **前端**：React 18 + TypeScript + Tailwind CSS 3 + React Router DOM + Zustand + Recharts
- **初始化工具**：vite-init (react-express-ts 模板)
- **后端**：Express 4 + TypeScript
- **数据库**：SQLite (better-sqlite3) —— 轻量级无需额外安装
- **CSV 解析**：csv-parse
- **认证**：JWT (jsonwebtoken) + bcryptjs
- **图标**：lucide-react
- **字体**：Google Fonts (Nunito + Quicksand)

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| /login | 登录页 |
| /register | 注册页 |
| /dashboard | 仪表盘（需认证） |
| /expenses | 消费记录列表（需认证） |
| /friends | 好友动态（需认证） |
| /profile | 个人资料（需认证） |

## 4. API 定义

### 认证相关

```typescript
// POST /api/auth/register
interface RegisterReq { username: string; email: string; password: string; }
interface UserRes { id: number; username: string; email: string; nickname: string; avatar_url: string; }

// POST /api/auth/login
interface LoginReq { username: string; password: string; }
interface LoginRes { token: string; user: UserRes; }
```

### 消费记录

```typescript
// POST /api/expenses
interface ExpenseReq { amount: number; category: string; expense_date: string; description?: string; }
interface ExpenseRes { id: number; user_id: number; amount: number; category: string; expense_date: string; description: string; created_at: string; }

// GET /api/expenses?page=1&limit=20
// GET /api/expenses/stats?month=2026-11
// POST /api/expenses/import (multipart/form-data: file)
// DELETE /api/expenses/:id
```

### 好友系统

```typescript
// POST /api/friends/request
interface FriendReq { friend_id: number; }

// GET /api/friends/list
// GET /api/friends/requests
// POST /api/friends/:id/accept
// DELETE /api/friends/:id/reject
// GET /api/friends/search?q=username
// GET /api/friends/:id/expenses
```

### 用户资料

```typescript
// GET /api/users/me
// PUT /api/users/me
interface UpdateUserReq { nickname?: string; avatar_url?: string; password?: string; }
```

## 5. 服务器架构图

```mermaid
flowchart LR
    A["Controller 层"] --> B["Service 层"]
    B --> C["DAO 数据访问层"]
    C --> D["SQLite 数据库"]
    E["认证中间件"] --> A
    F["CSV 解析模块"] --> B
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    USERS {
        integer id PK "自增主键"
        string username "用户名 唯一"
        string email "邮箱 唯一"
        string password_hash "密码哈希"
        string nickname "昵称"
        string avatar_url "头像URL"
        text bio "个人简介"
        datetime created_at "创建时间"
    }
    EXPENSES {
        integer id PK "自增主键"
        integer user_id FK "用户ID"
        real amount "金额"
        text category "类别"
        date expense_date "消费日期"
        text description "备注"
        datetime created_at "创建时间"
    }
    FRIENDSHIPS {
        integer id PK "自增主键"
        integer user_id FK "发起者ID"
        integer friend_id FK "接受者ID"
        text status "pending/accepted/rejected"
        datetime created_at "创建时间"
    }
    CATEGORIES {
        integer id PK "自增主键"
        text name "类别名"
        text emoji "图标emoji"
    }
    USERS ||--o{ EXPENSES : "has many"
    USERS ||--o{ FRIENDSHIPS : "requests"
    USERS ||--o{ FRIENDSHIPS : "receives"
```

### 6.2 数据定义语言

```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    nickname TEXT,
    avatar_url TEXT DEFAULT 'https://api.dicebear.com/7.x/fun-emoji/svg?seed=default',
    bio TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    category TEXT NOT NULL,
    expense_date DATE NOT NULL,
    description TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE friendships (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    friend_id INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (friend_id) REFERENCES users(id)
);

CREATE TABLE categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    emoji TEXT NOT NULL
);

-- 预设类别
INSERT INTO categories (name, emoji) VALUES 
('餐饮', '🍜'), ('交通', '🚌'), ('购物', '🛍️'), 
('娱乐', '🎮'), ('居住', '🏠'), ('医疗', '💊'), 
('教育', '📚'), ('运动', '⚽'), ('旅行', '✈️'), 
('礼物', '🎁'), ('其他', '📦');

-- 索引
CREATE INDEX idx_expenses_user ON expenses(user_id);
CREATE INDEX idx_expenses_date ON expenses(expense_date);
CREATE INDEX idx_friendships_user ON friendships(user_id, friend_id);
```
