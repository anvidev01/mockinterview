import type { RolePreset } from '@/domains/interview/types/interview.types';

export const ROLE_PRESETS: RolePreset[] = [
  {
    id: 'backend-systems',
    title: 'Senior Backend Engineer (Distributed Systems)',
    companyContext: 'High-throughput payments & ledger infrastructure',
    seniority: 'mid-senior',
    roundType: 'technical',
    resumeText: [
      'Senior Software Engineer | Ledger & API Platform (2022-Present)',
      '- Redesigned the checkout idempotency layer using Redis Lua scripts and PostgreSQL advisory locks, cutting p99 API latency from 420ms to 85ms at 18,000 req/s.',
      '- Built an asynchronous settlement reconciliation pipeline over AWS SQS and PostgreSQL, processing $2.4M/day with 99.98% SLA and zero double-charges.',
      '- Diagnosed connection-pool exhaustion during peak merchant payouts; introduced PgBouncer transaction pooling and reduced database CPU saturation by 62%.',
      '- Mentored 3 mid-level engineers on distributed tracing with OpenTelemetry and authored runbooks for incident triage.',
    ].join('\n'),
    jobDescriptionText: [
      'Role: Senior Backend Engineer, Core Payments Infrastructure',
      '- Design fault-tolerant, idempotent payment APIs handling >15,000 req/s with strict p99 latency budgets under 120ms.',
      '- Own relational data modeling, locking strategies, and query performance in high-volume PostgreSQL clusters.',
      '- Architect multi-region active-active failover across AWS regions to maintain availability during regional outages.',
      '- Operate Kafka event pipelines with consumer lag alerting, schema evolution, and dead-letter queue replay tooling.',
      '- Drive incident postmortems and mentor engineers on observability and operational reliability.',
    ].join('\n'),
    heroSampleWeakAnswer:
      'At my last company we had latency issues in our checkout API because traffic was growing fast. We basically refactored the database queries and added caching with Redis, which made things much faster and more reliable for merchants. Our team also monitored the queues closely so nothing got stuck.',
    heroSampleStrongAnswer:
      'When checkout traffic hit 18,000 req/s, our p99 latency spiked to 420ms because synchronous PostgreSQL row locks were queuing retries. I led the redesign of the idempotency layer: I paired atomic Redis Lua state checks for in-flight keys with PostgreSQL advisory locks for final ledger commits, choosing bounded Redis TTLs over distributed 2PC to avoid cross-node lock stalls. That cut p99 latency to 85ms and lowered database CPU by 62%. The trade-off was risking stale cache state during Redis failover, which I mitigated by falling back directly to the unique idempotency constraint in PostgreSQL.',
  },
  {
    id: 'growth-pm',
    title: 'Senior Growth Product Manager (PLG SaaS)',
    companyContext: 'Self-serve developer & team collaboration platform',
    seniority: 'mid-senior',
    roundType: 'behavioral',
    resumeText: [
      'Product Manager, Growth & Activation | Workspace Cloud (2021-Present)',
      '- Redesigned the first-run team invitation and template flow using Amplitude funnel diagnostics, lifting Day-7 activation from 31% to 50% (+19 percentage points).',
      '- Scaled experiment velocity from 4 to 11 A/B tests per quarter, driving +$1.8M in incremental self-serve ARR across SMB accounts.',
      '- Partnered with lifecycle marketing and engineering to optimize paywall timing, raising trial-to-paid conversion from 6.4% to 9.8%.',
      '- Built standardized experiment scorecards and led weekly cross-functional growth reviews with Design, Data, and Frontend leads.',
    ].join('\n'),
    jobDescriptionText: [
      'Role: Senior Growth Product Manager, Monetization & Expansion',
      '- Own self-serve activation, trial-to-paid conversion funnels, and disciplined A/B experimentation cadence.',
      '- Partner closely with Sales and RevOps to design enterprise sales-assisted expansion pricing and usage-based packaging.',
      '- Write SQL and dbt cohort attribution models directly to evaluate multi-touch retention and payback periods.',
      '- Align Design, Engineering, and Marketing leaders around clear quarterly ARR and retention targets.',
    ].join('\n'),
    heroSampleWeakAnswer:
      'We noticed a lot of new signups were dropping off before inviting teammates, so our team decided to simplify the onboarding screens and run some experiments. Everyone liked the new templates, and our activation and revenue numbers went up nicely over the next couple of quarters.',
    heroSampleStrongAnswer:
      'Our Amplitude funnel showed 69% of new workspaces stalled before creating a second collaborator, capping Day-7 activation at 31%. I ran qualitative exit interviews with 18 churned admins and discovered blank canvases forced too much upfront setup. I scoped a role-specific starter template flow and moved teammate invites after the first saved artifact instead of gating signup, a deliberate trade-off that lowered day-zero invites by 8% in exchange for higher completion. Across 11 quarterly A/B tests, I lifted Day-7 activation to 50% and trial-to-paid conversion from 6.4% to 9.8%, adding $1.8M in self-serve ARR.',
  },
  {
    id: 'data-analyst',
    title: 'Product Data Analyst (Experimentation & Retention)',
    companyContext: 'Two-sided marketplace & consumer subscription',
    seniority: 'early-career',
    roundType: 'technical',
    resumeText: [
      'Product Data Analyst | LoopMarket (2023-Present)',
      '- Built modular dbt and Snowflake SQL models replacing manual CSV pulls, saving 14 hours per week across Operations and Product.',
      '- Analyzed 18-month subscriber cohorts to isolate a billing-retry failure segment, guiding product fixes that preserved $420K in annualized retention.',
      '- Evaluated 28 A/B experiments and implemented CUPED variance reduction in Python, cutting average experiment runtime by 22%.',
      '- Created executive Tableau dashboards tracking buyer repeat rate, contribution margin, and funnel drop-off.',
    ].join('\n'),
    jobDescriptionText: [
      'Role: Product Data Analyst, Core Marketplace',
      '- Design, size, and analyze product A/B experiments with rigorous variance reduction and guardrail metrics.',
      '- Build clean, tested SQL and dbt transformation pipelines in a cloud data warehouse.',
      '- Apply causal inference techniques such as propensity score matching or difference-in-differences for non-randomized launches.',
      '- Own LookML semantic layer definitions in Looker so Product and Finance share consistent retention metrics.',
    ].join('\n'),
    heroSampleWeakAnswer:
      'In my current role I work with SQL and Python a lot to check A/B tests and build dashboards for stakeholders. When our experiments took too long to reach significance, we used some statistical adjustments to speed them up, and I also found a churn issue that saved the company money.',
    heroSampleStrongAnswer:
      'When marketplace experiments routinely needed 4 to 5 weeks to hit 80% statistical power, product teams started shipping unvalidated changes. I audited our assignment pipeline in Python and implemented CUPED variance reduction using pre-experiment 14-day buyer spend as the covariate, carefully excluding post-treatment attributes to prevent bias. That reduced required sample time by 22% across 28 A/B tests. Separately, I wrote dbt cohort models in Snowflake that uncovered a silent card-expiry retry gap, driving a targeted billing fix worth $420K in annualized retained revenue.',
  },
];
