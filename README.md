# OneBurst - 爆款内容生成助手

一键生成多平台爆款内容，支持小红书、抖音、公众号、知乎等平台的内容创作。

![](./first.png)
![](./second.png)
![](./third.png)

## 项目简介

OneBurst 是一个全栈内容生成助手，帮助创作者快速生成适合不同平台调性的爆款内容。通过 AI 大模型驱动，支持多模型对比生成，自动评分筛选最佳内容。

## 技术栈

### 前端
- **框架**: React 19 + TypeScript
- **构建**: Vite 8
- **样式**: Tailwind CSS 4
- **路由**: React Router 7
- **状态管理**: Zustand
- **图表**: Recharts

### 后端
- **框架**: FastAPI (Python 3.12+)
- **数据库**: Supabase (PostgreSQL)
- **AI 模型**: OpenAI, Anthropic, DeepSeek, Kimi, Qwen, GLM 等多模型支持
- **部署**: Uvicorn

## 功能特性

- 多平台内容生成（小红书、抖音、公众号、知乎、百度
- 多模型对比生成与自动评分
- 历史记录管理
- 用户认证与授权
- 实时流式输出

## 快速开始

### 环境要求
- Python 3.12+
- Node.js 20+
- Supabase 账号

### 安装依赖

```bash
# 安装后端依赖
make install-backend

# 安装前端依赖
make install-frontend

# 或手动安装
# 后端
cd backend && pip install -r requirements.txt

# 前端
cd frontend && npm install
```

### 环境配置

#### 后端配置
在 `backend/` 目录下创建 `.env` 文件：

```env
# 应用配置
APP_NAME=OneBurst
DEBUG=false

# Supabase 配置
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_KEY=your_service_key

# CORS 配置
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# 可选：各平台 LLM API Keys
OPENAI_API_KEY=your_openai_key
ANTHROPIC_API_KEY=your_anthropic_key
DEEPSEEK_API_KEY=your_deepseek_key
KIMI_API_KEY=your_kimi_key
QWEN_API_KEY=your_qwen_key
GLM_API_KEY=your_glm_key
```

#### 前端配置
在 `frontend/` 目录下创建 `.env.local` 文件：

```env
VITE_API_BASE_URL=http://localhost:8000/api
```

### 启动服务

```bash
# 使用 Makefile 启动
make backend     # 启动后端 (http://localhost:8000)
make frontend    # 启动前端 (http://localhost:5173)
make all         # 同时启动前后端

# 或手动启动
# 后端
cd backend && uvicorn app.main:app --reload --port 8000

# 前端
cd frontend && npm run dev
```

## 项目结构

```
oneburst/
├── frontend/              # 前端代码
│   ├── src/
│   │   ├── api/          # API 客户端
│   │   ├── components/   # 组件
│   │   ├── pages/        # 页面
│   │   ├── stores/       # Zustand 状态管理
│   │   └── ...
│   ├── package.json
│   └── vite.config.ts
│
├── backend/               # 后端代码
│   ├── app/
│   │   ├── domain/       # 领域层（实体、接口）
│   │   ├── application/  # 应用层（服务）
│   │   ├── infrastructure/ # 基础设施层（LLM、存储）
│   │   ├── presentation/ # 表现层（路由、Schema）
│   │   ├── config.py     # 配置管理
│   │   └── main.py       # 入口文件
│   ├── supabase/         # 数据库迁移
│   ├── requirements.txt
│   └── .env.example      # 环境变量示例
│
├── Makefile              # 常用命令
└── README.md
```

## 开发命令

| 命令 | 说明 |
|------|------|
| `make backend` | 启动后端开发服务器 |
| `make frontend` | 启动前端开发服务器 |
| `make all` | 同时启动前后端 |
| `make install-backend` | 安装后端依赖 |
| `make install-frontend` | 安装前端依赖 |

## 数据库迁移

```bash
# 迁移文件位于 backend/supabase/migrations/
# 使用 Supabase CLI 或直接在 Supabase Dashboard 执行 SQL
```

## API 文档

启动后端服务后访问：
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## 生产部署

### 后端
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

### 前端
```bash
cd frontend
npm install
npm run build
# 部署 dist/ 目录到静态服务器
```

## 贡献指南

1. Fork 本仓库
2. 创建特性分支：`git checkout -b feature/your-feature`
3. 提交更改：`git commit -am 'Add some feature'`
4. 推送分支：`git push origin feature/your-feature`
5. 提交 Pull Request

## 许可证

[MIT License](LICENSE)
