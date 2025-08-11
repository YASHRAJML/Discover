# Experiment Framework: Discover Mini A/B Testing Strategy

## Experiment Philosophy
Our experimentation framework follows a hypothesis-driven approach with clear success criteria, statistical rigor, and user-centric guardrails. Each test is designed to incrementally improve our North Star metric: Weekly Discovery Saves per User (WDSU).

## Primary Launch Experiment

### Hypothesis
"Users exposed to Discover Mini (weekly 30-track playlist with 15s previews and feedback) will have 25% higher weekly discovery saves compared to control group using existing Spotify discovery surfaces."

### Test Design
- **Type**: Randomized A/B test
- **Population**: New and existing users (registered 7+ days)
- **Sample Size**: 50,000 users per variant
- **Duration**: 4 weeks (capture 2 full weekly cycles)
- **Randomization**: User-level (prevents contamination)

### Variants
**Control (A)**: Existing Spotify experience
- Access to all current discovery surfaces
- Standard 30s previews
- Existing save/skip interface

**Treatment (B)**: Discover Mini
- Weekly 30-track personalized playlist
- 15s preview clips
- Save/Not for me/Improve feed actions
- "Because you liked..." reasons

### Success Metrics

#### Primary Metric
**Weekly Discovery Saves per User (WDSU)**
- **Definition**: Average number of tracks saved from discovery surfaces per user per week
- **Current Baseline**: 0.8 saves/week
- **Target**: 1.0 saves/week (+25% improvement)
- **MDE (Minimum Detectable Effect)**: 0.15 saves/week
- **Statistical Power**: 80%
- **Significance Level**: α = 0.05

#### Secondary Metrics
1. **Discovery Engagement Rate**: % users engaging with discovery weekly
2. **Preview Completion Rate**: % of previews listened to completion
3. **Time to First Save**: Days from exposure to first discovery save
4. **Discovery Session Length**: Average time spent in discovery per session

#### Guardrail Metrics
1. **Overall Listening Hours**: Ensure no cannibalization of core listening
2. **App Session Frequency**: Maintain daily/weekly usage patterns
3. **Premium Conversion**: No negative impact on free→paid funnel
4. **User Satisfaction (CSAT)**: Maintain >4.0/5.0 rating

### Statistical Methodology

#### Sample Size Calculation
```
Power Analysis for WDSU:
- Effect Size: 0.15 saves/week (0.8 → 0.95)
- Standard Deviation: 1.2 saves/week (based on historical data)
- Cohen's d = 0.15/1.2 = 0.125
- Required n per group: ~50,000 users
```

#### Analysis Plan
- **Primary Analysis**: Welch's t-test (unequal variances)
- **Robustness Checks**: Mann-Whitney U test, permutation test
- **Regression Analysis**: Control for user segment, tenure, listening history
- **Temporal Analysis**: Week-over-week trend analysis

#### Success Criteria
**Ship Decision**: Primary metric +15% AND no guardrail degradation >2%
**Kill Decision**: Primary metric flat OR any guardrail down >5%
**Iterate Decision**: Primary metric +5-15% OR mixed secondary results

## Secondary Experiments (Post-Launch)

### Experiment 2: Preview Length Optimization
**Question**: What's the optimal preview length for decision-making?

**Variants**: 10s vs 15s vs 20s vs 30s previews
**Primary Metric**: Preview-to-save conversion rate
**Sample**: 10,000 users per variant
**Duration**: 2 weeks

**Hypothesis**: 15s previews maximize conversion (sweet spot between engagement and decision confidence)

### Experiment 3: Feedback Granularity
**Question**: Does more granular feedback improve recommendation quality?

**Control**: Save/Not for me (binary)
**Treatment**: Save/Not for me/Love/Hate (4-point scale)
**Primary Metric**: Week 2-4 save rate (learning effect)
**Secondary**: User-reported recommendation satisfaction

### Experiment 4: Playlist Size Optimization
**Question**: What's the optimal number of tracks for discovery?

**Variants**: 15, 30, 45, 60 tracks per week
**Primary Metric**: Playlist completion rate
**Secondary**: Total saves per user
**Hypothesis**: 30 tracks balances choice and completion

### Experiment 5: Reason Transparency
**Question**: Do recommendation explanations increase trust and saves?

**Control**: No reasons shown
**Treatment A**: Simple reasons ("Because you liked pop")
**Treatment B**: Detailed reasons ("Because you liked [specific song] by [artist]")
**Primary Metric**: Save rate
**Secondary**: User trust survey (5-point scale)

## Guardrail Framework

### Automated Alerts
Set up real-time monitoring for:
- Daily save rate drops >20%
- App crashes related to discovery features
- Preview loading time >3 seconds P95
- User complaints mentions "discovery" spike

### Circuit Breakers
**Auto-kill conditions**:
- Primary metric down >10% for 48 hours
- Any guardrail metric down >15%
- User satisfaction drops below 3.5/5.0
- Technical error rate >5%

## Measurement Infrastructure

### Event Instrumentation
```javascript
// Key events for experiment tracking
trackEvent('discover_mini_exposed', {
  user_id, experiment_variant, cohort_week
});

trackEvent('track_preview_started', {
  track_id, preview_length_ms, variant
});

trackEvent('track_saved_from_discovery', {
  track_id, source: 'discover_mini', variant
});
```

### Data Pipeline
1. **Real-time**: Kafka stream → analytics warehouse
2. **Batch processing**: Daily experiment reports
3. **Dashboards**: Grafana visualization for stakeholders
4. **Alerts**: PagerDuty integration for guardrail violations

## Experiment Calendar (12 weeks)

| Week | Experiment | Status | Decision Point |
|------|------------|--------|----------------|
| 1-4 | Primary Launch Test | Running | Week 4: Ship/Kill/Iterate |
| 5-6 | Preview Length (if shipped) | Planned | Week 6: Optimize parameter |
| 7-8 | Feedback Granularity | Planned | Week 8: UX refinement |
| 9-10 | Playlist Size | Planned | Week 10: Volume optimization |
| 11-12 | Reason Transparency | Planned | Week 12: Trust & satisfaction |

## Risk Mitigation

### Technical Risks
- **Preview loading failures**: CDN redundancy, graceful degradation
- **Recommendation pipeline downtime**: Fallback to trending/popular tracks
- **Mobile performance**: Lazy loading, image optimization

### Business Risks
- **Cannibalization**: Monitor overall listening hours closely
- **User confusion**: Clear onboarding, progressive disclosure
- **Artist/label concerns**: Transparent preview usage analytics

### Statistical Risks
- **Multiple testing**: Bonferroni correction for secondary metrics
- **Simpson's paradox**: Segment-level analysis (new/existing users)
- **Network effects**: Monitor for cross-user contamination

---

*Framework Version: 2.0 | Last Updated: August 2024 | Owner: Discovery PM Team* 