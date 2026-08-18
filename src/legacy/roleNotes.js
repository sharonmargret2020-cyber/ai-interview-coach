// Curated interview-prep notes per role. These are static (work with no API) and
// give candidates a solid base; the AI tutor (later) covers anything not here.
// Shape: { overview, topics:[{title, points:[]}], questions:[], tips:[] }

export const ROLE_NOTES = {
  'Software Engineering': {
    overview:
      'SWE interviews usually mix coding (data structures & algorithms), system design, and behavioral rounds. Practice explaining your thinking out loud — interviewers grade how you reason, not just the final answer.',
    topics: [
      {
        title: 'Data Structures & Algorithms',
        points: [
          'Arrays, strings, hash maps/sets, stacks, queues, linked lists, trees, graphs, heaps.',
          'Core techniques: two pointers, sliding window, recursion, binary search, BFS/DFS, dynamic programming.',
          'Know time & space complexity (Big-O) for everything you use.',
          'Practice on LeetCode/HackerRank — aim for patterns, not memorizing solutions.',
        ],
      },
      {
        title: 'System Design (esp. for experienced)',
        points: [
          'Clarify requirements & scale first (users, reads/writes, latency).',
          'Building blocks: load balancers, caching, databases (SQL vs NoSQL), queues, CDNs.',
          'Discuss trade-offs: consistency vs availability, sharding, replication.',
          'Practice classics: URL shortener, news feed, chat app, rate limiter.',
        ],
      },
      {
        title: 'Languages & Fundamentals',
        points: [
          'Be fluent in at least one language (Python, Java, JS, C++, Go).',
          'OOP principles, memory management, concurrency basics.',
          'Git, testing, and basic CI/CD awareness.',
        ],
      },
      {
        title: 'Behavioral',
        points: [
          'Use STAR (Situation, Task, Action, Result) for every story.',
          'Prepare stories on conflict, failure, leadership, and a project you’re proud of.',
        ],
      },
    ],
    questions: [
      'Reverse a linked list / detect a cycle in a linked list.',
      'Find the two numbers in an array that sum to a target.',
      'Design a URL shortener like bit.ly.',
      'What happens when you type a URL into a browser and press Enter?',
      'Explain the difference between a process and a thread.',
      'Tell me about a bug that was hard to track down. How did you find it?',
    ],
    tips: [
      'Think aloud — narrate your approach before coding.',
      'Always state your assumptions and ask clarifying questions.',
      'Test your code with edge cases (empty input, nulls, duplicates).',
    ],
  },

  'Product Management': {
    overview:
      'PM interviews test product sense, analytical/metrics thinking, prioritization, and stakeholder communication. There’s rarely one right answer — they want structured reasoning.',
    topics: [
      {
        title: 'Product Sense & Design',
        points: [
          'Frameworks: CIRCLES, user → problem → solution → prioritize.',
          'Always start from the user and the problem, not the feature.',
          'Practice "Design a product for X" and "Improve product Y" questions.',
        ],
      },
      {
        title: 'Metrics & Analytics',
        points: [
          'Know AARRR (Acquisition, Activation, Retention, Revenue, Referral).',
          'Pick a North Star metric and define guardrail metrics.',
          'Be ready to diagnose: "Metric X dropped 20% — why?"',
        ],
      },
      {
        title: 'Prioritization',
        points: [
          'Frameworks: RICE, MoSCoW, value vs effort.',
          'Tie decisions back to business goals and user impact.',
        ],
      },
      {
        title: 'Execution & Stakeholders',
        points: [
          'Working with engineering, design, data; running a roadmap.',
          'Handling trade-offs, scope cuts, and saying no with reasons.',
        ],
      },
    ],
    questions: [
      'How would you improve [a product you use daily]?',
      'Design a product for elderly people to stay connected.',
      'Our daily active users dropped 15% last week — how do you investigate?',
      'How would you prioritize between two competing features?',
      'What’s your favorite product and why? How would you make it better?',
      'Tell me about a product decision you made with incomplete data.',
    ],
    tips: [
      'Structure first: lay out your framework before diving in.',
      'Always quantify impact and tie it to a metric.',
      'Talk about the user constantly — PMs are the user’s voice.',
    ],
  },

  'Data Science': {
    overview:
      'Data Science interviews cover statistics, machine learning, SQL/coding, and case studies. Expect to explain models simply and reason about messy, real-world data.',
    topics: [
      {
        title: 'Statistics & Probability',
        points: [
          'Distributions, hypothesis testing, p-values, confidence intervals.',
          'A/B testing: sample size, significance, common pitfalls.',
          'Bias vs variance, correlation vs causation.',
        ],
      },
      {
        title: 'Machine Learning',
        points: [
          'Supervised vs unsupervised; regression vs classification.',
          'Key models: linear/logistic regression, trees, random forest, gradient boosting, k-means.',
          'Overfitting, regularization, cross-validation, evaluation metrics (precision/recall, ROC-AUC, RMSE).',
          'Feature engineering and handling missing/imbalanced data.',
        ],
      },
      {
        title: 'SQL & Coding',
        points: [
          'Joins, group by, window functions, subqueries.',
          'Python with pandas/numpy; basic data wrangling.',
        ],
      },
      {
        title: 'Case Studies',
        points: [
          'Translate a business problem into a data problem.',
          'Define metrics, propose an approach, discuss validation.',
        ],
      },
    ],
    questions: [
      'Explain the bias-variance trade-off.',
      'How would you design an A/B test for a new feature?',
      'When would you use random forest over logistic regression?',
      'How do you handle an imbalanced dataset?',
      'Write a SQL query to find the second-highest salary.',
      'A model performs great in training but poorly in production — why?',
    ],
    tips: [
      'Explain models in plain language, then add the math.',
      'Always discuss how you’d validate and measure success.',
      'Show you understand the business goal behind the data.',
    ],
  },

  'UX / Product Design': {
    overview:
      'Design interviews focus on your process, portfolio, design critique, and craft. They want to see how you think through problems and collaborate, not just pretty screens.',
    topics: [
      {
        title: 'Design Process',
        points: [
          'Empathize → Define → Ideate → Prototype → Test (design thinking).',
          'User research methods: interviews, surveys, usability testing.',
          'Personas, journey maps, information architecture.',
        ],
      },
      {
        title: 'Portfolio & Case Studies',
        points: [
          'Tell the story: problem, your role, process, decisions, outcome.',
          'Show trade-offs and what you learned, not just final UI.',
          'Quantify impact where possible (conversion, task time, satisfaction).',
        ],
      },
      {
        title: 'Craft & Principles',
        points: [
          'Visual hierarchy, typography, color, spacing, accessibility (WCAG).',
          'Interaction patterns, responsive/mobile design.',
          'Familiarity with Figma and design systems.',
        ],
      },
      {
        title: 'Whiteboard / App Critique',
        points: [
          'Practice "Design X" exercises out loud.',
          'Be able to critique an existing app constructively.',
        ],
      },
    ],
    questions: [
      'Walk me through a project in your portfolio end to end.',
      'Design an app to help people drink more water.',
      'How do you handle disagreement with a PM or engineer on a design?',
      'Critique the UX of an app you used recently.',
      'How do you make designs accessible?',
      'How do you measure whether a design is successful?',
    ],
    tips: [
      'Lead with the problem and the user, not the visuals.',
      'Always explain *why* behind each design decision.',
      'Show collaboration — design is a team sport.',
    ],
  },

  Marketing: {
    overview:
      'Marketing interviews test strategy, channel knowledge, analytics, and creativity. Be ready to back ideas with metrics and show you understand the funnel.',
    topics: [
      {
        title: 'Strategy & Funnel',
        points: [
          'Marketing funnel: awareness → consideration → conversion → retention → advocacy.',
          'Segmentation, targeting, positioning (STP); the 4 Ps.',
          'Brand vs performance marketing.',
        ],
      },
      {
        title: 'Channels',
        points: [
          'SEO/SEM, content, email, social, paid ads, influencer, partnerships.',
          'Know strengths, costs, and metrics of each channel.',
        ],
      },
      {
        title: 'Analytics & Metrics',
        points: [
          'CAC, LTV, ROAS, conversion rate, CTR, churn.',
          'Attribution basics; reading a campaign dashboard.',
          'A/B testing copy, creative, and landing pages.',
        ],
      },
      {
        title: 'Campaigns & Creativity',
        points: [
          'Building a campaign: goal, audience, message, channels, measurement.',
          'Storytelling and a strong value proposition.',
        ],
      },
    ],
    questions: [
      'How would you launch a new product with a limited budget?',
      'Walk me through a campaign you ran and its results.',
      'How do you measure the ROI of a marketing channel?',
      'Our customer acquisition cost is rising — what do you do?',
      'How would you grow our social media presence?',
      'Describe a campaign that failed and what you learned.',
    ],
    tips: [
      'Always connect creative ideas to measurable goals.',
      'Know your numbers: CAC, LTV, conversion rates.',
      'Show you can balance brand-building with performance.',
    ],
  },

  Sales: {
    overview:
      'Sales interviews assess your process, communication, resilience, and ability to handle objections. Often includes a role-play or mock pitch.',
    topics: [
      {
        title: 'Sales Process',
        points: [
          'Prospecting → qualifying → discovery → demo → proposal → close → follow-up.',
          'Qualification frameworks: BANT, MEDDIC.',
          'Building and managing a pipeline.',
        ],
      },
      {
        title: 'Discovery & Needs',
        points: [
          'Asking great questions; active listening.',
          'Uncovering pain points and quantifying the cost of inaction.',
        ],
      },
      {
        title: 'Objections & Closing',
        points: [
          'Common objections: price, timing, authority, competition.',
          'Feel-Felt-Found and other objection-handling techniques.',
          'Closing techniques and creating urgency honestly.',
        ],
      },
      {
        title: 'Mindset & Metrics',
        points: [
          'Resilience, handling rejection, persistence.',
          'Know your numbers: quota attainment, win rate, ACV.',
        ],
      },
    ],
    questions: [
      'Sell me this pen / this product.',
      'Walk me through your sales process from lead to close.',
      'How do you handle a prospect who says "your price is too high"?',
      'Tell me about your biggest deal — how did you win it?',
      'How do you recover after losing a major deal?',
      'How do you prioritize your pipeline?',
    ],
    tips: [
      'Listen more than you talk — discovery wins deals.',
      'Always tie your product to the customer’s specific pain.',
      'Show resilience; rejection is part of the job.',
    ],
  },

  'Customer Success': {
    overview:
      'CS interviews focus on retention, relationship-building, problem-solving, and handling tough conversations. They want empathy plus a data-driven, proactive mindset.',
    topics: [
      {
        title: 'Onboarding & Adoption',
        points: [
          'Driving time-to-value; structured onboarding plans.',
          'Measuring product adoption and usage health.',
        ],
      },
      {
        title: 'Retention & Churn',
        points: [
          'Identifying churn-risk signals early.',
          'Renewal strategy, QBRs (Quarterly Business Reviews).',
          'Metrics: NRR, churn rate, CSAT, NPS, health score.',
        ],
      },
      {
        title: 'Escalations & Conflict',
        points: [
          'De-escalating an angry customer calmly.',
          'Coordinating with support, product, and sales.',
        ],
      },
      {
        title: 'Growth',
        points: [
          'Spotting upsell/cross-sell opportunities.',
          'Turning happy customers into advocates/references.',
        ],
      },
    ],
    questions: [
      'How do you handle an angry customer threatening to cancel?',
      'Walk me through how you’d onboard a new enterprise client.',
      'How do you identify a customer at risk of churning?',
      'A customer wants a feature we don’t have — what do you do?',
      'How do you measure customer success?',
      'Tell me about a time you turned an unhappy customer around.',
    ],
    tips: [
      'Lead with empathy, then move to solutions.',
      'Be proactive — prevent problems before they escalate.',
      'Know retention metrics like NRR and health scores.',
    ],
  },

  Finance: {
    overview:
      'Finance interviews test accounting, valuation, financial modeling, and judgment. Technical accuracy matters — know your formulas cold and explain the "why".',
    topics: [
      {
        title: 'Accounting Fundamentals',
        points: [
          'The 3 statements: income statement, balance sheet, cash flow — and how they link.',
          'Walk through how a $10 depreciation flows across all three.',
          'Working capital, accruals, revenue recognition.',
        ],
      },
      {
        title: 'Valuation',
        points: [
          'DCF (discounted cash flow): free cash flow, WACC, terminal value.',
          'Comparable companies and precedent transactions.',
          'Enterprise value vs equity value.',
        ],
      },
      {
        title: 'Financial Modeling',
        points: [
          'Building a 3-statement model; assumptions and drivers.',
          'Excel proficiency, sensitivity analysis.',
        ],
      },
      {
        title: 'Markets & Judgment',
        points: [
          'Ratios: P/E, EV/EBITDA, ROE, current ratio.',
          'Awareness of macro factors and current markets.',
        ],
      },
    ],
    questions: [
      'Walk me through a DCF.',
      'How do the three financial statements connect?',
      'If depreciation goes up by $10, what happens across the statements?',
      'What’s the difference between enterprise value and equity value?',
      'Which valuation method would you trust most and why?',
      'Walk me through your resume / why finance?',
    ],
    tips: [
      'Know the technical formulas precisely — accuracy is judged.',
      'Always explain the reasoning, not just the number.',
      'Practice walking through a DCF and the 3-statement link out loud.',
    ],
  },
}

// Fallback for custom roles (no curated notes available yet).
export function getNotes(role) {
  if (ROLE_NOTES[role]) return ROLE_NOTES[role]
  return {
    overview: `Curated notes aren't available yet for "${role}". Here's a universal interview-prep checklist that works for any role. (The AI tutor — coming when you add API credit — will be able to generate detailed, role-specific notes for any custom role.)`,
    topics: [
      {
        title: 'Research the role & company',
        points: [
          'Study the job description and map your skills to each requirement.',
          'Learn the company’s product, mission, competitors, and recent news.',
          'Understand the day-to-day responsibilities of the role.',
        ],
      },
      {
        title: 'Core skills & knowledge',
        points: [
          'List the hard skills the role needs and review your weakest ones.',
          'Prepare concrete examples that prove each skill.',
        ],
      },
      {
        title: 'Behavioral stories (STAR)',
        points: [
          'Prepare 5–6 stories: a success, a failure, conflict, leadership, learning fast.',
          'Structure each with Situation, Task, Action, Result.',
        ],
      },
      {
        title: 'Your questions for them',
        points: [
          'Prepare thoughtful questions about the team, role, and growth.',
        ],
      },
    ],
    questions: [
      'Tell me about yourself.',
      'Why this role and why this company?',
      'What’s your greatest strength and weakness?',
      'Tell me about a challenge you overcame.',
      'Where do you see yourself in 5 years?',
      'Do you have any questions for us?',
    ],
    tips: [
      'Use the STAR method for behavioral questions.',
      'Always have 2–3 questions ready to ask them.',
      'Research the company thoroughly before the interview.',
    ],
  }
}
