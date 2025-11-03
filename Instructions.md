# Instructions

Hello, and thanks for taking the time to interview with us at Tracksuit! This is
a take-home exercise we'd like you to complete. This shouldn't be hard and
shouldn't take very long — if it takes more than a few hours you're
over-thinking it!

<!-- deno-fmt-ignore-start -->
> [!Note] 
> This task is meant to give us something to talk over in your technical
> interview. It should feel similar to the kind of day-to-day work you're used
> to doing. We're not trying to trick you with something that requires fancy
> algorithms to solve.
<!-- deno-fmt-ignore-end -->

## Background

Imagine you are a developer at a promising startup called Suit Tracker Inc. Here
at Suit Tracker, we have a huge network of well-paid interns that hang out at
malls and note down what people are wearing out there in the wild. We then get
our data science team to tell us what it all means.

Our office fax is ringing off the hook with potential customers wanting to sign
up to receive our fashion insights.

<p align="center">
   <img height="250" src="./assets/cs-team.jpg">
</p>

Right now we're faxing reports every month to our customers with our findings.
But as we get more and more customers we're having problems keeping up with the
number of reports we have to send out every month.

If only there were a better way. 🤷

## Solution

We're working on a new feature in our World Wide Web app called _Insights_,
which will allow customers to log in and see what data science has found out,
all without us having to fax anything out at all! We think this is the key to
taking our business to the next level.

## The Task

One of our top developers, Chuggs, has been working on it. But we've just found
out they were injured in a terrible interview accident, and we need your help to
get the project over the line.

Before they went under for surgery, Chuggs told us the work was nearly complete
and everything done so far is pretty much flawless. They just had to write two
more endpoints for working with insights — one to create an insight, and another
to delete an insight — and hook those up to their frontend.

So, we need you to:

1. Complete those two unfinished endpoints

2. Complete the missing frontend integrations with those new endpoints

3. Fix any bug Chuggs might have missed

4. Read through and understand the implementation pretty well, since you'll be
   maintaining this code

Do it for Chuggs.

## Extra For Experts (or Seniors)

Our eccentric American investor tells us that we'll unlock a huge funding
milestone if we get this Insights feature working--they will personally
helicopter us a briefcase of sequentially-numbered USD bills for our next
funding round if we can pull this off.

We're confident you've got this, so we're already planning to scale our
engineering team at Suit Tracker from ~~5~~ 4 engineers to 20.

In your opinion, what are we missing that would enable us to scale the team out
and collaborate on this codebase more effectively? Have a think and be prepared
to chat about your thoughts in the interview.

---

## Refactoring Summary: Scaling Preparation

After completing the core tasks, I identified several architectural issues that
would hinder collaboration at scale. Here's what I implemented:

### **Backend Refactoring: Separation of Concerns**

The original `main.ts` (146 lines) was doing everything: configuration, database
setup, routing, business logic, and error handling. This violates the Single
Responsibility Principle and makes the codebase hard to maintain.

**What I implemented:**

1. **Configuration Layer** (`server/config/`)
   - `env.ts`: Centralized environment variable loading
   - `database.ts`: Database initialization separated from application startup

2. **Domain Layer** (`server/domain/insights/`)
   - `repository.ts`: Data access abstraction (wraps operations)
   - `service.ts`: Business logic orchestration
   - Provides clear boundaries between data access and business rules

3. **API Layer** (`server/api/`)
   - `controllers/`: HTTP request/response handling
   - `routes/`: Route definitions
   - `middleware/error-handler.ts`: Centralized error handling
   - `app.ts`: Application setup with dependency injection

4. **Simplified Main Entry Point**
   - `main.ts` reduced to 14 lines (from 146)
   - Pure orchestration: load config → initialize DB → create app → start server

**Benefits:**
- **Single Responsibility**: Each layer has one clear purpose
- **Testability**: Each layer can be tested independently (e.g., test services without HTTP)
- **Maintainability**: Easy to locate and modify code
- **Scalability**: Multiple engineers can work on different layers simultaneously

### **Frontend Refactoring: API Abstraction**

API calls were scattered directly in components, making them hard to maintain and
test.

**What I implemented:**

1. **Centralized API Client** (`client/src/api/`)
   - `client.ts`: Handles all HTTP communication with consistent error handling
   - `endpoints/insights.ts`: Type-safe API endpoint definitions

2. **Custom Hooks** (`client/src/hooks/`)
   - `useInsights.ts`: Encapsulates data fetching logic, loading states, and error handling
   - Components become pure UI components

3. **Refactored Components**
   - Components no longer contain `fetch` calls
   - All API communication goes through the centralized client

**Benefits:**
- **Single Source of Truth**: Change API base URL or add auth in one place
- **Consistency**: All API calls use the same error handling patterns
- **Testability**: Easy to mock the API client for component tests
- **Reusability**: API client can be used across the application

### **What This Enables for Team Collaboration**

1. **Parallel Development**: 
   - Backend engineers can work on services/repositories
   - Frontend engineers can work on components
   - API layer provides a clear contract between teams

2. **Onboarding**: 
   - New engineers can understand the codebase structure quickly
   - Clear separation makes it obvious where to add new features

3. **Testing Strategy**:
   - Unit tests for services (without HTTP)
   - Integration tests for controllers (without database)
   - E2E tests for full flow

4. **Code Review**:
   - Smaller, focused PRs (e.g., "Add validation to service layer")
   - Clear boundaries reduce merge conflicts

### **Additional Improvements Made**

- **Centralized Error Handling**: Consistent error responses across all endpoints
- **Transaction Management**: Reusable transaction helper for atomic operations
- **Input Validation**: Centralized validation utilities
- **Type Safety**: Proper TypeScript types throughout the stack

### **What's Still Missing (Future Improvements)**

While this refactoring addresses code organization, scaling to 20 engineers would
also benefit from:

1. **Documentation**: CONTRIBUTING.md, ARCHITECTURE.md, API documentation
2. **CI/CD Pipeline**: Automated testing, linting, and deployment
3. **Database Migrations**: Version-controlled schema changes
4. **Observability**: Structured logging, error tracking (Sentry), metrics
5. **Code Quality Tools**: Pre-commit hooks, automated code review
6. **Environment Management**: Better secrets handling, feature flags
7. **Testing Infrastructure**: E2E tests, load testing, visual regression

These foundational improvements would make the codebase production-ready and
enable confident collaboration at scale.
