// Multiple-choice question bank per role for the mock test (works offline).
// Each: { q, options:[4], answer: <index of correct option>, explain }

export const MCQ_BANK = {
  'Software Engineering': [
    { q: 'What is the average time complexity of a hash map lookup?', options: ['O(n)', 'O(1)', 'O(log n)', 'O(n²)'], answer: 1, explain: 'Hash maps give average O(1) lookups via hashing.' },
    { q: 'Which data structure works on a First-In-First-Out (FIFO) basis?', options: ['Stack', 'Queue', 'Tree', 'Heap'], answer: 1, explain: 'A queue removes items in the order they were added (FIFO). A stack is LIFO.' },
    { q: 'What is the time complexity of binary search on a sorted array?', options: ['O(n)', 'O(n²)', 'O(log n)', 'O(1)'], answer: 2, explain: 'Binary search halves the search space each step → O(log n).' },
    { q: 'Which traversal visits a tree level by level?', options: ['Depth-First Search (DFS)', 'Breadth-First Search (BFS)', 'In-order', 'Pre-order'], answer: 1, explain: 'BFS uses a queue to visit nodes level by level.' },
    { q: 'Hiding an object’s internal state behind methods is called…', options: ['Inheritance', 'Polymorphism', 'Encapsulation', 'Recursion'], answer: 2, explain: 'Encapsulation bundles data with the methods that operate on it and hides internals.' },
    { q: 'Which sorting algorithm has O(n²) worst-case time?', options: ['Merge sort', 'Bubble sort', 'Heap sort', 'Counting sort'], answer: 1, explain: 'Bubble sort is O(n²). Merge and heap sort are O(n log n).' },
  ],
  'Product Management': [
    { q: 'What does MVP stand for?', options: ['Most Valuable Product', 'Minimum Viable Product', 'Maximum Value Plan', 'Market Validation Phase'], answer: 1, explain: 'An MVP is the simplest version that delivers value and lets you learn.' },
    { q: 'In the RICE framework, what does the “E” stand for?', options: ['Engagement', 'Effort', 'Engineering', 'Estimate'], answer: 1, explain: 'RICE = Reach, Impact, Confidence, Effort.' },
    { q: 'A “North Star metric” is best described as…', options: ['Total revenue', 'The single metric that best captures core value delivered', 'Number of features shipped', 'Daily standup count'], answer: 1, explain: 'It’s the one metric that best reflects the value users get.' },
    { q: 'In the AARRR funnel, what is the first stage?', options: ['Activation', 'Revenue', 'Acquisition', 'Retention'], answer: 2, explain: 'AARRR = Acquisition, Activation, Retention, Revenue, Referral.' },
    { q: 'Which is primarily a retention signal?', options: ['Cost per click', 'Repeat usage / churn rate', 'Ad impressions', 'Number of competitors'], answer: 1, explain: 'Repeat usage and churn directly reflect whether users stay.' },
    { q: 'What should a good PM start from when designing a feature?', options: ['The technology', 'The user and their problem', 'The competitor', 'The deadline'], answer: 1, explain: 'Great products start from the user and the problem, not the solution.' },
  ],
  'Data Science': [
    { q: 'Overfitting means a model…', options: ['Is too simple to learn', 'Fits training data well but generalizes poorly', 'Has too little data', 'Runs too slowly'], answer: 1, explain: 'Overfit models memorize training noise and fail on new data.' },
    { q: 'Which metric is most misleading on an imbalanced dataset?', options: ['Precision', 'Recall', 'Accuracy', 'F1 score'], answer: 2, explain: 'Accuracy looks high even if the model ignores the rare class.' },
    { q: 'Supervised learning requires…', options: ['Labeled data', 'No data', 'Only images', 'Unlabeled data only'], answer: 0, explain: 'Supervised learning trains on input→label pairs.' },
    { q: 'k-means is an example of…', options: ['Classification', 'Clustering (unsupervised)', 'Regression', 'Reinforcement learning'], answer: 1, explain: 'k-means groups unlabeled data into k clusters.' },
    { q: 'A p-value below 0.05 typically indicates…', options: ['No effect', 'A statistically significant result', 'A bug', 'Perfect accuracy'], answer: 1, explain: 'It suggests the result is unlikely due to chance (at the 5% level).' },
    { q: 'Regularization (e.g. L1/L2) primarily helps reduce…', options: ['Underfitting', 'Overfitting', 'Data size', 'Training speed'], answer: 1, explain: 'It penalizes complexity, reducing overfitting.' },
  ],
  'UX / Product Design': [
    { q: 'What is the first stage of design thinking?', options: ['Prototype', 'Empathize', 'Test', 'Launch'], answer: 1, explain: 'Design thinking: Empathize → Define → Ideate → Prototype → Test.' },
    { q: 'WCAG guidelines are about…', options: ['Color theory', 'Accessibility', 'Animation', 'Pricing'], answer: 1, explain: 'WCAG = Web Content Accessibility Guidelines.' },
    { q: 'A wireframe is best described as…', options: ['A final visual design', 'A low-fidelity layout/structure', 'A user survey', 'A color palette'], answer: 1, explain: 'Wireframes show structure and layout before visual polish.' },
    { q: 'A “persona” in UX is…', options: ['A real customer', 'A fictional representation of a target user', 'A design tool', 'A pricing tier'], answer: 1, explain: 'Personas summarize a user segment’s goals and needs.' },
    { q: 'Which is a popular UI/UX design tool?', options: ['Figma', 'Jenkins', 'Postman', 'Kubernetes'], answer: 0, explain: 'Figma is widely used for UI design and prototyping.' },
    { q: 'Usability testing is mainly used to…', options: ['Pick brand colors', 'Observe real users completing tasks', 'Write code', 'Set prices'], answer: 1, explain: 'It reveals where real users struggle with a design.' },
  ],
  Marketing: [
    { q: 'CAC stands for…', options: ['Customer Acquisition Cost', 'Cost After Conversion', 'Campaign Activity Count', 'Customer Activity Cycle'], answer: 0, explain: 'CAC = the cost to acquire one new customer.' },
    { q: 'LTV stands for…', options: ['Long-Term Value', 'Lifetime Value', 'Lead-To-Visit', 'Live Traffic Volume'], answer: 1, explain: 'LTV = total value a customer brings over their lifetime.' },
    { q: 'SEO stands for…', options: ['Social Engagement Optimization', 'Search Engine Optimization', 'Sales Email Outreach', 'Site Entry Order'], answer: 1, explain: 'SEO improves organic ranking in search engines.' },
    { q: 'The top of the marketing funnel is about…', options: ['Closing sales', 'Awareness', 'Retention', 'Refunds'], answer: 1, explain: 'Funnel: Awareness → Consideration → Conversion → Retention.' },
    { q: 'CTR measures…', options: ['Cost To Run', 'Click-Through Rate', 'Customer Trust Rating', 'Conversion Total Revenue'], answer: 1, explain: 'CTR = clicks ÷ impressions.' },
    { q: 'ROAS stands for…', options: ['Rate Of Average Sales', 'Return On Ad Spend', 'Reach Of All Segments', 'Revenue Of Annual Sales'], answer: 1, explain: 'ROAS = revenue generated per dollar of ad spend.' },
  ],
  Sales: [
    { q: 'BANT is a framework for…', options: ['Closing deals', 'Qualifying leads', 'Cold emailing', 'Forecasting'], answer: 1, explain: 'BANT = Budget, Authority, Need, Timing — for qualification.' },
    { q: 'What is usually the first stage of the sales process?', options: ['Closing', 'Prospecting', 'Negotiation', 'Onboarding'], answer: 1, explain: 'You first find and reach out to potential customers (prospecting).' },
    { q: 'The “discovery” call is mainly about…', options: ['Pitching hard', 'Understanding the customer’s needs/pain', 'Signing the contract', 'Giving a discount'], answer: 1, explain: 'Discovery uncovers needs so you can tailor the solution.' },
    { q: 'Upselling means…', options: ['Selling a cheaper option', 'Selling a higher-tier or larger version', 'Refunding a customer', 'Ending a deal'], answer: 1, explain: 'Upselling moves a customer to a more valuable option.' },
    { q: 'Cross-selling means…', options: ['Selling a complementary product', 'Lowering the price', 'Firing a client', 'Cold calling'], answer: 0, explain: 'Cross-selling offers related/complementary products.' },
    { q: 'A common way to handle a price objection is to…', options: ['Immediately drop the price', 'Reframe around value and ROI', 'End the call', 'Ignore it'], answer: 1, explain: 'Tie price to the value/outcome the customer gets.' },
  ],
  'Customer Success': [
    { q: 'NPS measures…', options: ['Server uptime', 'Customer loyalty / likelihood to recommend', 'Ad spend', 'Code quality'], answer: 1, explain: 'NPS = Net Promoter Score, a loyalty/recommendation metric.' },
    { q: 'Churn refers to…', options: ['New signups', 'Customers leaving/cancelling', 'Revenue growth', 'Feature releases'], answer: 1, explain: 'Churn is the rate at which customers stop using the product.' },
    { q: 'The main goal of onboarding is…', options: ['Upselling immediately', 'Getting customers to value quickly', 'Reducing staff', 'Writing docs'], answer: 1, explain: 'Good onboarding shortens time-to-value.' },
    { q: 'QBR stands for…', options: ['Quick Bug Report', 'Quarterly Business Review', 'Quality Baseline Rating', 'Queue-Based Routing'], answer: 1, explain: 'A QBR is a periodic review of value delivered with a customer.' },
    { q: 'NRR stands for…', options: ['New Revenue Rate', 'Net Revenue Retention', 'Negative Refund Ratio', 'Normal Renewal Rule'], answer: 1, explain: 'NRR tracks revenue retained + expanded from existing customers.' },
    { q: 'A “health score” is used to…', options: ['Rank employees', 'Predict churn/expansion risk for an account', 'Set ad budgets', 'Measure page speed'], answer: 1, explain: 'It signals which accounts are thriving or at risk.' },
  ],
  Finance: [
    { q: 'Which are the three core financial statements?', options: ['Budget, Forecast, Ledger', 'Income statement, Balance sheet, Cash flow', 'P/E, EPS, ROE', 'Assets, Debts, Taxes'], answer: 1, explain: 'The three statements: income statement, balance sheet, cash flow statement.' },
    { q: 'DCF stands for…', options: ['Daily Cash Flow', 'Discounted Cash Flow', 'Debt Coverage Factor', 'Direct Capital Funding'], answer: 1, explain: 'DCF values an asset by discounting its future cash flows.' },
    { q: 'The accounting equation is…', options: ['Assets = Liabilities + Equity', 'Revenue = Cost + Profit', 'Equity = Assets + Liabilities', 'Profit = Price × Units'], answer: 0, explain: 'Assets = Liabilities + Equity always balances.' },
    { q: 'The P/E ratio is…', options: ['Profit ÷ Expenses', 'Price ÷ Earnings', 'Payments ÷ Equity', 'Principal ÷ Earnings'], answer: 1, explain: 'P/E = share price ÷ earnings per share.' },
    { q: 'WACC stands for…', options: ['Weighted Average Cost of Capital', 'Working Asset Cash Cycle', 'Wholesale Annual Credit Cost', 'Weighted Annual Capital Charge'], answer: 0, explain: 'WACC is the blended cost of a firm’s debt and equity.' },
    { q: 'EBITDA excludes…', options: ['Revenue', 'Interest, Taxes, Depreciation & Amortization', 'All expenses', 'Cash'], answer: 1, explain: 'EBITDA = Earnings Before Interest, Taxes, Depreciation & Amortization.' },
  ],
}

const GENERIC_MCQS = [
  { q: 'In the STAR method, what does “S” stand for?', options: ['Strategy', 'Situation', 'Solution', 'Summary'], answer: 1, explain: 'STAR = Situation, Task, Action, Result.' },
  { q: 'What should you research most before an interview?', options: ['The interviewer’s salary', 'The company, role, and product', 'The office Wi-Fi', 'Competitor lawsuits'], answer: 1, explain: 'Know the company, the role, and what they build.' },
  { q: 'A strong question to ask the interviewer is…', options: ['When is lunch?', 'What does success look like in this role?', 'Can I leave early?', 'How much do you earn?'], answer: 1, explain: 'Thoughtful questions about the role show genuine interest.' },
  { q: 'When asked about a weakness, the best approach is to…', options: ['Say you have none', 'Name a real one and how you’re improving it', 'Blame others', 'List five weaknesses'], answer: 1, explain: 'Show self-awareness plus growth.' },
  { q: 'Behavioral questions are best answered with…', options: ['A one-word answer', 'A structured story (STAR)', 'A long unrelated story', 'Silence'], answer: 1, explain: 'STAR keeps answers specific and structured.' },
]

export function getMcqs(role) {
  return MCQ_BANK[role] || GENERIC_MCQS
}
