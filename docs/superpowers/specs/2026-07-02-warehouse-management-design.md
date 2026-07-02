# 仓库管理系统 - 设计文档

> 日期：2026-07-02
> 状态：已确认

## 概述

一个面向小团队（3-10 人）的仓库管理系统，支持 Web 端和 PWA 手机端。管理货物的入库、出库、库存和价格统计，支持库存预警。

---

## 功能范围

### 核心功能

1. **货物管理** — 新增/编辑/删除货物，设置默认单价、预警阈值
2. **入库管理** — 登记入库记录，自动更新库存，支持多种计量单位
3. **出库管理** — 登记出库记录，默认填入预设单价但可手动调整，自动计算总价，自动扣减库存
4. **统计分析** — 按时间段和货物筛选，展示每种货物的出库数量、出库金额、全部货物总金额
5. **库存预警** — 当库存量 <= 预警阈值时，仪表盘突出提示
6. **用户管理** — 管理员可新增/删除用户、分配角色

### 计量单位

支持混合类型，用户在创建货物时自由输入单位（件、箱、kg、吨、米 等）。

### 价格逻辑

- 每件货物可预设默认单价
- 出库时自动填入默认单价，操作员可手动修改
- 系统自动计算 `total_price = quantity × unit_price`
- 仅管理员可设置/修改货物的默认单价

---

## 权限模型

| 操作 | 管理员 | 普通员工 |
|------|:---:|:---:|
| 查看库存/记录 | ✅ | ✅ |
| 入库/出库操作 | ✅ | ✅ |
| 新增/编辑货物 | ✅ | ✅ |
| 设置货物默认单价 | ✅ | ❌ |
| 删除货物/记录 | ✅ | ❌ |
| 管理用户 | ✅ | ❌ |

认证方式：JWT，登录后存 httpOnly cookie。

---

## 数据模型

### User
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int (PK) | 自增 |
| username | String (unique) | 登录名 |
| passwordHash | String | bcrypt 哈希 |
| role | Enum("admin", "staff") | 角色 |
| createdAt | DateTime | 创建时间 |

### Product
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int (PK) | 自增 |
| name | String | 货物名称 |
| code | String? | 编号/条码（可选） |
| unit | String | 计量单位，自由输入 |
| unitPrice | Float | 默认单价 |
| alertThreshold | Float (default: 0) | 预警阈值 |
| currentStock | Float (default: 0) | 当前库存（缓存值，出入库时同步更新） |
| createdAt | DateTime | |
| updatedAt | DateTime | |

### InboundRecord
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int (PK) | 自增 |
| productId | Int (FK → Product) | |
| quantity | Float | 入库数量 |
| operatorId | Int (FK → User) | 操作人 |
| note | String? | 备注 |
| createdAt | DateTime | 入库时间 |

### OutboundRecord
| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int (PK) | 自增 |
| productId | Int (FK → Product) | |
| quantity | Float | 出库数量 |
| unitPrice | Float | 实际销售单价 |
| totalPrice | Float | 小计 = quantity × unitPrice |
| operatorId | Int (FK → User) | 操作人 |
| note | String? | 备注 |
| createdAt | DateTime | 出库时间 |

---

## 页面结构

| 页面 | 路由 | 功能 |
|------|------|------|
| 登录 | `/login` | 用户名密码登录 |
| 仪表盘 | `/` | 库存预警列表、今日出入库摘要、快捷入库/出库入口 |
| 货物管理 | `/products` | 表格列表 + 新增/编辑弹窗，设置单价和预警阈值 |
| 入库记录 | `/inbound` | 记录列表（支持时间/货物筛选）+ 新增入库表单 |
| 出库记录 | `/outbound` | 记录列表 + 新增出库表单（含调价） |
| 统计分析 | `/stats` | 时间段 + 货物筛选，出库数量/金额统计表 + 汇总 |
| 用户管理 | `/users` | 仅管理员，用户列表 + 新增/删除 |
| 系统设置 | `/settings` | 修改密码、数据导出 |

布局：左侧固定侧边栏 + 右侧内容区。手机端侧边栏变为底部导航或汉堡菜单。

---

## API 路由

```
POST   /api/auth/login
POST   /api/auth/logout
GET    /api/auth/me

GET    /api/products
POST   /api/products            (admin)
PUT    /api/products/[id]       (admin 可改价格)
DELETE /api/products/[id]       (admin)

GET    /api/inbound
POST   /api/inbound

GET    /api/outbound
POST   /api/outbound

GET    /api/stats/overview
GET    /api/stats/report

GET    /api/users               (admin)
POST   /api/users               (admin)
DELETE /api/users/[id]          (admin)

GET    /api/settings
PUT    /api/settings
```

所有 API（除 login）均需携带 JWT cookie，后端校验角色权限。

---

## 技术栈

| 层次 | 选型 |
|------|------|
| 框架 | Next.js 15 (App Router) |
| 语言 | TypeScript |
| ORM | Prisma + SQLite |
| UI 组件 | shadcn/ui + Tailwind CSS |
| 表单 | React Hook Form + Zod |
| 表格 | TanStack Table |
| 图表 | Recharts |
| 认证 | jose (JWT) |
| PWA | next-pwa |

---

## 离线策略 (PWA)

- 静态资源（HTML/CSS/JS）通过 Service Worker 缓存，离线可打开
- 历史记录页面可查看已缓存的列表数据
- 新增操作需要网络（提交到服务器），网络恢复后自动同步提示
- 暂不做完整离线写入队列（保持简单，避免数据冲突）
