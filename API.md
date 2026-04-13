# 麻将组局平台 API 文档

## 基础信息

- 基础URL: `http://localhost:3000/api`
- 所有响应格式为 JSON
- 认证接口需要在请求头中携带 `Authorization: Bearer <token>`

## 响应格式

```json
{
  "success": true/false,
  "message": "提示信息",
  "data": {}
}
```

---

## 1. 用户认证接口

### 1.1 用户注册

**POST** `/auth/register`

**请求体:**
```json
{
  "username": "string",    // 必填，3-20字符，只能包含字母、数字和下划线
  "password": "string",    // 必填，至少6个字符
  "nickname": "string",    // 可选，昵称
  "phone": "string"        // 可选，手机号格式 1[3-9]XXXXXXXXX
}
```

**响应:**
```json
{
  "success": true,
  "message": "注册成功",
  "data": {
    "user": {
      "id": 1,
      "username": "testuser",
      "nickname": "测试用户",
      "phone": "13800138000",
      "avatar": null,
      "createdAt": "2026-04-13T00:00:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

### 1.2 用户登录

**POST** `/auth/login`

**请求体:**
```json
{
  "username": "string",    // 必填
  "password": "string"     // 必填
}
```

**响应:**
```json
{
  "success": true,
  "message": "登录成功",
  "data": {
    "user": {
      "id": 1,
      "username": "testuser",
      "nickname": "测试用户",
      "phone": "13800138000",
      "avatar": null
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

### 1.3 退出登录

**POST** `/auth/logout`

**请求头:** `Authorization: Bearer <token>`

**响应:**
```json
{
  "success": true,
  "message": "退出登录成功"
}
```

**说明:** 退出登录后，该token将被加入黑名单，无法继续使用。

---

## 2. 组局接口

### 2.1 创建组局

**POST** `/rooms`

**请求头:** `Authorization: Bearer <token>`

**请求体:**
```json
{
  "title": "string",           // 必填，2-100字符
  "description": "string",     // 可选，描述
  "mahjongType": "string",     // 必填，麻将类型
  "maxPlayers": 4,             // 必填，2-4人
  "address": "string",         // 必填，地址
  "longitude": 116.4074,       // 可选，经度
  "latitude": 39.9042,         // 可选，纬度
  "gameTime": "2026-04-14T10:00:00.000Z"  // 必填，组局时间（ISO 8601格式）
}
```

**麻将类型枚举:**
- `SICHUAN` - 四川麻将
- `GUANGDONG` - 广东麻将
- `HUNAN` - 湖南麻将
- `JIANGSU` - 江苏麻将
- `ZHEJIANG` - 浙江麻将
- `BEIJING` - 北京麻将
- `OTHER` - 其他

**响应:**
```json
{
  "success": true,
  "message": "组局创建成功",
  "data": {
    "id": 1,
    "title": "周末四川麻将局",
    "description": "欢迎新手加入",
    "mahjongType": "SICHUAN",
    "maxPlayers": 4,
    "address": "北京市朝阳区某麻将馆",
    "longitude": 116.4074,
    "latitude": 39.9042,
    "gameTime": "2026-04-14T10:00:00.000Z",
    "status": "PENDING",
    "creator": {
      "id": 1,
      "username": "testuser",
      "nickname": "测试用户",
      "avatar": null
    },
    "participants": [...],
    "createdAt": "2026-04-13T00:00:00.000Z"
  }
}
```

### 2.2 获取组局列表

**GET** `/rooms`

**查询参数:**
- `status` - 可选，状态筛选: `PENDING`, `COMPLETED`, `CANCELLED`, `ALL`（默认ALL）
- `mahjongType` - 可选，麻将类型筛选
- `page` - 可选，页码，默认1
- `pageSize` - 可选，每页数量，默认10，最大50

**响应:**
```json
{
  "success": true,
  "data": {
    "list": [...],
    "pagination": {
      "page": 1,
      "pageSize": 10,
      "total": 100,
      "totalPages": 10
    }
  }
}
```

### 2.3 获取组局详情

**GET** `/rooms/:id`

**响应:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "title": "周末四川麻将局",
    "mahjongType": "SICHUAN",
    "maxPlayers": 4,
    "currentPlayers": 2,
    "address": "北京市朝阳区某麻将馆",
    "gameTime": "2026-04-14T10:00:00.000Z",
    "status": "PENDING",
    "creator": {...},
    "participants": [...]
  }
}
```

### 2.4 加入组局

**POST** `/rooms/:id/join`

**请求头:** `Authorization: Bearer <token>`

**响应:**
```json
{
  "success": true,
  "message": "加入组局成功",
  "data": {
    "id": 1,
    "status": "PENDING",  // 满员时自动变为 COMPLETED
    "participants": [...],
    "currentPlayers": 2
  }
}
```

### 2.5 退出组局

**POST** `/rooms/:id/leave`

**请求头:** `Authorization: Bearer <token>`

**响应:**
```json
{
  "success": true,
  "message": "退出组局成功"
}
```

**注意:** 组局创建者不能退出，只能取消组局。

### 2.6 取消组局

**POST** `/rooms/:id/cancel`

**请求头:** `Authorization: Bearer <token>`

**响应:**
```json
{
  "success": true,
  "message": "组局已取消"
}
```

**注意:** 只有组局创建者才能取消组局。

---

## 3. 个人中心接口

### 3.1 获取用户信息

**GET** `/user/profile`

**请求头:** `Authorization: Bearer <token>`

**响应:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "username": "testuser",
    "nickname": "测试用户",
    "phone": "13800138000",
    "avatar": null,
    "createdAt": "2026-04-13T00:00:00.000Z",
    "updatedAt": "2026-04-13T00:00:00.000Z"
  }
}
```

### 3.2 更新用户信息

**PUT** `/user/profile`

**请求头:** `Authorization: Bearer <token>`

**请求体:**
```json
{
  "nickname": "新昵称",
  "avatar": "https://example.com/avatar.jpg",
  "phone": "13900139000"
}
```

**响应:**
```json
{
  "success": true,
  "message": "用户信息更新成功",
  "data": {...}
}
```

### 3.3 修改密码

**PUT** `/user/password`

**请求头:** `Authorization: Bearer <token>`

**请求体:**
```json
{
  "oldPassword": "string",     // 必填，原密码
  "newPassword": "string"      // 必填，新密码（至少6个字符）
}
```

**响应:**
```json
{
  "success": true,
  "message": "密码修改成功"
}
```

### 3.4 获取当前组局

**GET** `/user/current-rooms`

**请求头:** `Authorization: Bearer <token>`

**响应:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "title": "进行中的组局",
      "status": "PENDING",
      "gameTime": "2026-04-14T10:00:00.000Z",
      "currentPlayers": 2,
      "maxPlayers": 4
    }
  ]
}
```

### 3.5 获取组局历史

**GET** `/user/room-history`

**请求头:** `Authorization: Bearer <token>`

**查询参数:**
- `page` - 可选，页码，默认1
- `pageSize` - 可选，每页数量，默认10

**响应:**
```json
{
  "success": true,
  "data": {
    "list": [
      {
        "id": 1,
        "title": "已完成的组局",
        "status": "COMPLETED",
        "gameTime": "2026-04-10T10:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 10,
      "total": 5,
      "totalPages": 1
    }
  }
}
```

### 3.6 获取用户统计

**GET** `/user/stats`

**请求头:** `Authorization: Bearer <token>`

**响应:**
```json
{
  "success": true,
  "data": {
    "totalJoined": 10,      // 参与组局总数
    "totalCreated": 5,      // 创建组局总数
    "completedCount": 8,    // 完成的组局数
    "cancelledCount": 2     // 取消的组局数
  }
}
```

---

## 4. 健康检查

**GET** `/health`

**响应:**
```json
{
  "success": true,
  "message": "服务运行正常",
  "timestamp": "2026-04-13T00:00:00.000Z"
}
```

---

## 状态码说明

| 状态码 | 说明 |
|--------|------|
| 200 | 请求成功 |
| 201 | 创建成功 |
| 400 | 请求参数错误 |
| 401 | 未认证或认证失败 |
| 403 | 权限不足 |
| 404 | 资源不存在 |
| 500 | 服务器内部错误 |

---

## 麻将类型说明

| 类型值 | 说明 |
|--------|------|
| SICHUAN | 四川麻将 |
| GUANGDONG | 广东麻将 |
| HUNAN | 湖南麻将 |
| JIANGSU | 江苏麻将 |
| ZHEJIANG | 浙江麻将 |
| BEIJING | 北京麻将 |
| OTHER | 其他类型 |

---

## 组局状态说明

| 状态值 | 说明 |
|--------|------|
| PENDING | 待组局，人数未满 |
| COMPLETED | 组局完成，人数已满 |
| CANCELLED | 已取消 |
