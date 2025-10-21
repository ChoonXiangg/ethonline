# ASI Agent System - Quick Reference

## Agent Overview

| Agent | File | Purpose |
|-------|------|---------|
| **Treasury** | `treasury/treasuryAgent.js` | Check balances, send rebalancing alerts |
| **Coordinator** | `coordinator/coordinatorAgent.js` | Parse requests, structure payment data |
| **Summary** | `summary/summaryAgent.js` | Generate summaries, manage confirmations |
| **Route Optimizer** | `route-optimizer/routeOptimizerAgent.js` | MeTTa reasoning, optimize routes, batch transactions |
| **Status** | `status/statusAgent.js` | Track request lifecycle, generate reports |
| **Financial Analysis** | `financial-analysis/financialAnalysisAgent.js` | Analyze history, provide insights |

## Request Statuses

- `pending` - Waiting for financial department approval
- `approved` - Approved, ready for route optimization
- `processing` - Transaction being executed
- `done` - Payment completed successfully
- `rejected` - Rejected by financial department
- `failed` - Transaction failed, needs review
- `cancelled` - Cancelled by employee

## API Endpoints

### Employee Operations

```bash
# Submit Payroll Request
POST /api/agents/payroll
Body: {
  "naturalLanguage": "50% ETH and 50% USDC",
  "recipientAddress": "0x...",
  "totalAmount": 5000,
  "employeeId": "EMP-001"
}

# Check Status
GET /api/agents/status?requestId=REQ-123

# Get Financial Analysis
POST /api/agents/analysis
Body: {
  "employeeId": "EMP-001",
  "query": "previous 5 payrolls"
}
```

### Financial Department Operations

```bash
# Get Pending Requests
GET /api/agents/pending

# Approve Request
POST /api/agents/approve
Body: {
  "requestId": "REQ-123",
  "approved": true
}

# Reject Request
POST /api/agents/approve
Body: {
  "requestId": "REQ-123",
  "approved": false
}
```

### System Operations

```bash
# Health Check
GET /api/agents/health
```

## Code Examples

### Initialize System

```javascript
import PayrollAgentSystem from './agents/index.js';

const system = new PayrollAgentSystem();
await system.initialize();
```

### Submit Request (Natural Language)

```javascript
const result = await system.processPayrollRequest({
  naturalLanguage: "I want 50% ETH and 50% USDC",
  recipientAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  totalAmount: 5000,
  employeeId: "EMP-001"
});

console.log('Request ID:', result.requestId);
```

### Submit Request (Structured)

```javascript
const result = await system.processPayrollRequest({
  paymentSplit: [
    { asset: 'ETH', percentage: 50 },
    { asset: 'USDC', percentage: 50 }
  ],
  recipientAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  totalAmount: 5000,
  employeeId: "EMP-001",
  schedule: { frequency: 'monthly', dayOfMonth: 15 }
});
```

### Check Status

```javascript
const status = await system.checkStatus('REQ-123');

console.log('Status:', status.status);
console.log('Description:', status.statusDescription);
console.log('Next Action:', status.nextAction);
console.log('Timeline:', status.timeline);
```

### Approve Request

```javascript
const result = await system.approveRequest('REQ-123', true);

console.log('Status:', result.status);
console.log('Cost Savings:', result.details?.costAnalysis.savingsPercentage);
```

### Get Pending Requests

```javascript
const pending = system.getPendingRequests();

console.log(`${pending.length} requests pending`);
pending.forEach(req => {
  console.log(`- ${req.requestId}: ${req.jsonPayload.employee.id}`);
});
```

### Financial Analysis

```javascript
const analysis = await system.getAnalysis(
  'EMP-001',
  'Give me analysis of my previous 5 payrolls'
);

console.log('Analysis:', analysis.analysis);
console.log('Insights:', analysis.insights);
console.log('Recommendations:', analysis.recommendations);
```

## Natural Language Examples

The Coordinator Agent can parse these natural language requests:

```
"I want my paycheck to be 50% ETH and 50% USDC"
"100% USDC payment"
"Split 30% ETH, 40% USDC, 30% USDT"
"Pay me in ETH monthly"
"I want weekly payments in USDC"
```

## Supported Chains

- Ethereum (high liquidity, high gas)
- Arbitrum (low gas, high speed)
- Polygon (low cost)
- Base (low gas, fast)
- Optimism (low gas, reliable)

## Supported Assets

- ETH
- USDC
- USDT
- MATIC

## Key Features

### Route Optimization
- **Batching**: Groups similar transactions (same chain + asset)
- **Cost Savings**: Up to 70% reduction in gas fees
- **MeTTa Reasoning**: Uses knowledge graphs to find optimal paths
- **Multi-Chain**: Automatic bridge selection

### Financial Analysis
- **Spending Trends**: Increasing, decreasing, or stable
- **Asset Distribution**: Shows asset allocation preferences
- **Chain Usage**: Which chains are used most
- **Cost Breakdown**: Gas, bridging, swap costs
- **Payment Frequency**: Detects monthly, biweekly, weekly patterns

### Treasury Management
- **Balance Monitoring**: Tracks across all chains
- **Rebalancing Alerts**: Automatic alerts when low
- **Sufficient Funds Check**: Validates before processing

## Files Structure

```
agents/
├── index.js                          # Main system
├── utils/
│   ├── baseAgent.js                 # Base class
│   └── agentOrchestrator.js         # Orchestrator
├── treasury/treasuryAgent.js
├── coordinator/coordinatorAgent.js
├── summary/summaryAgent.js
├── route-optimizer/routeOptimizerAgent.js
├── status/statusAgent.js
├── financial-analysis/financialAnalysisAgent.js
├── examples/test.js                  # Test suite
├── README.md                         # Full docs
├── INTEGRATION_GUIDE.md              # Integration
├── AGENT_SUMMARY.md                  # Summary
└── QUICK_REFERENCE.md                # This file

pages/api/agents/
├── payroll.js                        # Submit
├── approve.js                        # Approve/reject
├── status.js                         # Check status
├── analysis.js                       # Analysis
├── pending.js                        # List pending
└── health.js                         # Health
```

## Testing

```bash
# Run test suite
npm run test:agents

# Or directly
node agents/examples/test.js
```

## Common Patterns

### Employee Dashboard

```javascript
// Get employee's requests
const requests = await system.checkStatus({
  employeeId: 'EMP-001'
});

// Show pending
const pending = requests.filter(r => r.status === 'pending');

// Show completed
const completed = requests.filter(r => r.status === 'done');
```

### Finance Dashboard

```javascript
// Get all pending for approval
const pending = system.getPendingRequests();

// Batch approve
for (const req of pending) {
  if (shouldApprove(req)) {
    await system.approveRequest(req.requestId, true);
  }
}
```

### Status Polling

```javascript
// Poll for status updates
const interval = setInterval(async () => {
  const status = await system.checkStatus(requestId);

  if (status.status === 'done') {
    console.log('Payment completed!');
    clearInterval(interval);
  }
}, 5000); // Check every 5 seconds
```

## Environment Setup

Add to `.env.local`:

```bash
# Optional: For production
DATABASE_URL=postgresql://...
AVAIL_API_KEY=your_key
ASI_API_KEY=your_key
```

## Production Checklist

- [ ] Replace Map with database
- [ ] Add authentication to API endpoints
- [ ] Integrate real Avail Nexus SDK
- [ ] Add WebSocket for real-time updates
- [ ] Set up monitoring and logging
- [ ] Add rate limiting
- [ ] Implement caching
- [ ] Add job queue for async processing
- [ ] Deploy agents to Agentverse
- [ ] Connect to real MeTTa engine

## Support

- **Full Documentation**: See [README.md](./README.md)
- **Integration Examples**: See [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md)
- **Implementation Details**: See [AGENT_SUMMARY.md](./AGENT_SUMMARY.md)
- **Source Code**: All agents in `agents/` directory
