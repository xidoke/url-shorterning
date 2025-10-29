# Building a Production URL Shortener

> A comprehensive guide documenting the journey of building a scalable, production-ready URL shortener from scratch using NestJS, Prisma, and modern best practices.

---

## 📖 About This Book

This book is a **living documentation** of a real-world project built with modern web technologies. It's not just a tutorial—it's a **technical memoir** that captures:

- ✅ **Architecture decisions** and the reasoning behind them
- ✅ **Implementation strategies** with real code examples
- ✅ **Mistakes made** and lessons learned
- ✅ **Best practices** discovered through experience
- ✅ **Problem-solving approaches** for complex challenges

**Target Audience:**
- Backend developers wanting to understand production systems
- Engineers learning NestJS and TypeScript
- Architects interested in scalable system design
- Anyone building API services at scale

---

## 📚 Two Versions, Two Purposes

This book comes in **two versions** to serve different learning needs:

### 🎯 **Essential Guide** (`/essential/`)

**Perfect for:**
- Getting a comprehensive overview in 2-3 days
- Understanding key decisions and patterns
- Learning best practices quickly
- Reference during development

**Content:**
- ~150-200 pages
- High-level architecture and decisions
- Key code snippets (10-30 lines)
- Focus on "what" and "why"

### 🔬 **Deep Dive** (`/deep-dive/`)

**Perfect for:**
- Understanding implementation details
- Learning from mistakes and debugging journeys
- Mastering edge cases and optimizations
- Deep technical knowledge

**Content:**
- ~400-500 pages
- Line-by-line code walkthrough
- Complete implementations with annotations
- Detailed debugging stories
- Performance analysis and optimizations
- Focus on "how" and "why not"

---

## 🗺️ Book Structure

### **Part 0: Preface & Setup**
Introduction, vision, tech stack, and environment setup

### **Part I: Foundation Architecture** (3 chapters)
1. Why Monorepo? (pnpm + TurboRepo)
2. Database Architecture (Prisma + Snowflake IDs)
3. Development Workflow (cross-platform, hot reload)

### **Part II: Core Domains** (3 chapters)
4. Links Management (CRUD, short codes, idempotency)
5. High-Performance Redirect (<20ms latency)
6. Users & Tiers (multi-tier access control)

### **Part III: Authentication & Security** (3 chapters)
7. Authentication System (JWT + Passport.js)
8. Refresh Token Rotation (security patterns)
9. Authorization with CASL (RBAC + policies)

### **Part IV: API Standards & Error Handling** (2 chapters)
10. Standardized API Responses (RFC 9457)
11. Rate Limiting (tier-based, Redis-backed)

### **Part V: Infrastructure & Observability** (3 chapters)
12. Multi-Tier Caching Strategy (L1 + L2 + L3)
13. Monitoring & Health Checks
14. ID Generation at Scale (Snowflake + Base62)

### **Part VI: Code Organization & Best Practices** (2 chapters)
15. Package Architecture (workspace packages)
16. NestJS Patterns (DI, modules, testing)

### **Part VII: Testing & Quality** (2 chapters)
17. Testing Strategy (unit → integration → E2E)
18. Type Safety & Validation (TypeScript + class-validator)

### **Part VIII: Deployment & Scaling** (2 chapters)
19. Production Readiness (configs, Docker, graceful shutdown)
20. Scaling Path (1K → 100K QPS roadmap)

### **Part IX: Retrospective & Future** (2 chapters)
21. Top 10 Mistakes & Lessons
22. What's Next? (roadmap, improvements)

---

## 🚀 Quick Start

### Choose Your Path:

**Option 1: Fast Track (Essential Guide)**
```bash
# Start reading from Part 0
cd book/essential/
cat 00-preface.md
```

**Option 2: Complete Journey (Deep Dive)**
```bash
# Start from the beginning with full details
cd book/deep-dive/
cat 00-preface.md
```

**Option 3: Topic-Specific**
```bash
# Jump to a specific topic you're interested in
# Example: Understanding authentication
cat book/essential/part-03-auth/07-authentication.md
```

---

## 📊 Project Stats

- **Lines of Code**: ~5,000+ TypeScript
- **Packages**: 6 workspace packages
- **API Endpoints**: 15+ REST endpoints
- **Database Models**: 8 core models
- **Target Performance**: 100K QPS, <20ms p50 latency
- **Test Coverage**: 80%+
- **Architecture Decisions**: 7 documented ADRs

---

## 🛠️ Technologies Covered

### Core Stack
- **Backend**: NestJS 10, Node.js 22
- **Language**: TypeScript (strict mode)
- **Database**: PostgreSQL 14+ with Prisma ORM
- **Cache**: Redis 6+ (multi-tier strategy)
- **Monorepo**: pnpm + TurboRepo

### Key Patterns
- Repository Pattern
- Domain-Driven Design
- Multi-Tier Caching
- JWT Authentication
- Policy-Based Authorization (CASL)
- Idempotency Keys
- Snowflake ID Generation
- Rate Limiting (fixed-window)

### Infrastructure
- Docker & Docker Compose
- Health Checks
- Graceful Shutdown
- Horizontal Scaling
- Database Replication (covered in scaling)

---

## 📖 How to Read This Book

### For Beginners:
1. **Start with Essential Guide** - Get the big picture first
2. **Follow chronologically** - Parts are ordered by dependency
3. **Run the code** - Clone the repo and experiment
4. **Revisit Deep Dive** - Come back for implementation details

### For Experienced Engineers:
1. **Skim Essential Guide** - Quick overview of decisions
2. **Jump to Deep Dive** - Focus on chapters relevant to you
3. **Study ADRs** - Understand architectural trade-offs
4. **Compare with your approach** - Learn alternative patterns

### For Specific Topics:
- **Authentication?** → Part III (Chapters 7-9)
- **Performance?** → Part II & V (Chapters 5, 12, 14)
- **Testing?** → Part VII (Chapters 17-18)
- **Scaling?** → Part VIII (Chapter 20)
- **Code Organization?** → Part VI (Chapters 15-16)

---

## 🎓 What You'll Learn

By the end of this book, you'll understand:

✅ **Architecture**: How to structure a production NestJS monorepo
✅ **Performance**: Multi-tier caching, sub-20ms latency strategies
✅ **Security**: JWT auth, refresh token rotation, RBAC + policies
✅ **Scalability**: Horizontal scaling path from 1K to 100K QPS
✅ **Code Quality**: Type safety, testing strategies, error handling
✅ **Best Practices**: Repository pattern, DI, package boundaries
✅ **Production**: Environment management, health checks, deployment
✅ **Mistakes to Avoid**: Real lessons from actual development

---

## 🔗 Related Resources

- **Source Code**: `/apps/api`, `/packages/*`
- **Documentation**: `/docs/` (ADRs, architecture, planning)
- **CLAUDE.md**: AI assistant instructions and project guidelines
- **tests/**: Unit, integration, and E2E test examples

---

## 📝 Book Maintenance

This book is **actively maintained** and updated with each sprint:

- **Current Version**: Sprint 2 (Authentication & Security)
- **Last Updated**: 2025-10-28
- **Next Update**: Sprint 3 completion

New chapters are added as the project evolves, ensuring this remains a living document.

---

## 💡 How to Use This Book

### As a Learning Resource:
- Read sequentially for full understanding
- Follow along by building the project yourself
- Experiment with the code examples
- Compare your solutions to ours

### As a Reference:
- Jump to specific chapters for quick answers
- Use as a pattern library for your projects
- Reference ADRs for decision-making
- Copy-paste code snippets (with understanding!)

### As a Teaching Tool:
- Use chapters as course modules
- Assign specific parts as reading material
- Discuss mistakes and alternatives
- Build on top of this foundation

---

## 🙏 Acknowledgments

This book documents a real project built with assistance from:
- **Claude AI** (Anthropic) - Development acceleration and knowledge synthesis
- **NestJS Community** - Framework patterns and best practices
- **Prisma Team** - Database tooling and ORM design
- **Open Source Contributors** - Libraries and tools used throughout

---

## 📧 Feedback & Questions

This is a living document. If you have:
- Questions about implementations
- Suggestions for improvements
- Corrections or clarifications
- Topics you'd like covered in more depth

Please open an issue or discussion in the project repository.

---

## 🚦 Reading Status

**Your Progress:**

- [ ] Part 0: Preface & Setup
- [ ] Part I: Foundation Architecture
- [ ] Part II: Core Domains
- [ ] Part III: Authentication & Security
- [ ] Part IV: API Standards
- [ ] Part V: Infrastructure
- [ ] Part VI: Code Organization
- [ ] Part VII: Testing
- [ ] Part VIII: Production
- [ ] Part IX: Retrospective

---

**Ready to begin?** Start with the [Preface](./essential/00-preface.md) or jump straight into [Chapter 1: Why Monorepo?](./essential/part-01-foundation/01-monorepo.md)

Happy reading! 📚✨
