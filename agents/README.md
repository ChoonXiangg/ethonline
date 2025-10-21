# ASI Alliance Agent System for Payroll Management

This directory contains the complete implementation of the autonomous multi-agent system for cross-chain payroll and treasury management.

## Overview

The system consists of 6 specialized AI agents that work together to automate payroll processing, optimize cross-chain transactions, and provide financial insights:

1. **Treasury Agent** - Monitors company wallet balances and sends rebalancing alerts
2. **Coordinator Agent** - Collects payment details and structures requests
3. **Summary Agent** - Generates summaries and manages confirmations
4. **Route Optimizer Agent** - Uses MeTTa knowledge graphs to find optimal payment routes
5. **Status Agent** - Tracks request status throughout the lifecycle
6. **Financial Analysis Agent** - Provides comprehensive payroll analytics

## Directory Structure

```
agents/
├── index.js                    # Main entry point
├── utils/
│   ├── baseAgent.js           # Base agent class
│   └── agentOrchestrator.js   # Workflow orchestration
├── treasury/
│   └── treasuryAgent.js       # Treasury management
├── coordinator/
│   └── coordinatorAgent.js    # Payment coordination
├── summary/
│   └── summaryAgent.js        # Summary generation
├── route-optimizer/
│   └── routeOptimizerAgent.js # Route optimization with MeTTa
├── status/
│   └── statusAgent.js         # Status tracking
└── financial-analysis/
    └── financialAnalysisAgent.js # Financial analytics
```

## Workflow

### Employee Payroll Request Flow

1. **Employee submits request** via chat interface
   - Example: "I want my paycheck to be 50% ETH and 50% USDC"

2. **Treasury Agent** checks company balances
   - Validates sufficient funds
   - Sends rebalancing alerts to finance dept if needed (not visible to employee)

3. **Coordinator Agent** structures the request
   - Extracts payment details, schedule, recipient address
   - Creates structured payment data

4. **Summary Agent** generates summary
   - Creates human-readable summary
   - Generates JSON payload with status: "pending"
   - Asks employee for confirmation

5. **Status: Pending**
   - Request waits for financial department approval
   - Employee can check status anytime

6. **Financial Department** reviews and approves
   - Views all pending requests in dashboard
   - Clicks approve/reject for each request

7. **Route Optimizer Agent** (on approval)
   - Groups multiple requests together
   - Uses MeTTa knowledge graphs to find optimal routes
   - Minimizes gas fees through batching

8. **Status: Processing**
   - Routes are executed via Avail Nexus SDK
   - Transactions are submitted

9. **Status: Done**
   - Payment completed
   - Transaction hashes recorded

10. **Financial Analysis Agent** (on request)
    - Employee can ask for analysis: "Give me analysis of my previous 5 payrolls"
    - Provides insights, trends, and recommendations

## API Endpoints

### Employee Interface

#### Submit Payroll Request
```javascript
POST /api/agents/payroll
Content-Type: application/json

{
  "naturalLanguage": "I want my paycheck to be 50% ETH and 50% USDC",
  "recipientAddress": "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  "totalAmount": 5000
}
```

#### Check Status
```javascript
GET /api/agents/status?requestId=REQ-123456
```

#### Get Financial Analysis
```javascript
POST /api/agents/analysis
Content-Type: application/json

{
  "employeeId": "EMP-001",
  "query": "Give me analysis of my previous 5 payrolls"
}
```

### Financial Department Interface

#### Get Pending Requests
```javascript
GET /api/agents/pending
```

#### Approve/Reject Request
```javascript
POST /api/agents/approve
Content-Type: application/json

{
  "requestId": "REQ-123456",
  "approved": true
}
```

#### System Health
```javascript
GET /api/agents/health
```

## Usage Examples

### Example 1: Basic Payroll Request

```javascript
import PayrollAgentSystem from './agents/index.js';

// Initialize the system
const system = new PayrollAgentSystem();
await system.initialize();

// Submit a payroll request
const result = await system.processPayrollRequest({
  naturalLanguage: "I want my paycheck to be 50% ETH and 50% USDC",
  recipientAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  totalAmount: 5000
});

console.log('Request ID:', result.requestId);
console.log('Summary:', result.summary);
```

### Example 2: Financial Department Approval

```javascript
// Get pending requests
const pending = system.getPendingRequests();
console.log(`${pending.length} requests pending approval`);

// Approve a request
const approval = await system.approveRequest('REQ-123456', true);
console.log('Approval result:', approval);
```

### Example 3: Check Request Status

```javascript
const status = await system.checkStatus('REQ-123456');
console.log('Status:', status.status);
console.log('Timeline:', status.timeline);
console.log('Next Action:', status.nextAction);
```

### Example 4: Financial Analysis

```javascript
const analysis = await system.getAnalysis(
  'EMP-001',
  'Give me analysis of my previous 5 payrolls'
);

console.log('Insights:', analysis.insights);
console.log('Recommendations:', analysis.recommendations);
```

## Request Statuses

- **pending**: Waiting for financial department approval
- **approved**: Approved and ready for route optimization
- **processing**: Transaction in progress
- **done**: Payment completed successfully
- **rejected**: Request rejected by financial department
- **failed**: Payment failed - requires review
- **cancelled**: Request cancelled by employee

## Key Features

### 1. Intelligent Route Optimization
The Route Optimizer Agent uses MeTTa-style knowledge graphs to:
- Group similar transactions to reduce gas fees
- Find optimal bridging routes across chains
- Minimize total execution costs by up to 70%

### 2. Multi-Chain Support
Supports payments across:
- Ethereum
- Arbitrum
- Polygon
- Base
- Optimism

### 3. Treasury Management
- Real-time balance monitoring across all chains
- Automatic rebalancing alerts
- Sufficient funds validation

### 4. Financial Intelligence
- Spending trend analysis
- Asset distribution insights
- Cost optimization recommendations
- Payment frequency detection

## Integration with ASI Alliance Components

### ASI:One Chat Interface
The natural language processing capabilities allow employees to interact with agents using plain English:
- "Pay the engineering team this Friday"
- "What's the cheapest way to pay 50 contractors?"
- "I want my salary split 30% ETH, 70% USDC"

### MeTTa Knowledge Graphs
The Route Optimizer Agent uses MeTTa reasoning to:
- Analyze chain characteristics (gas prices, liquidity, reliability)
- Reason about optimal execution paths
- Learn from historical transaction data
- Update knowledge base with new information

### Avail Nexus SDK Integration
While the current implementation uses simulated transactions, production integration would:
- Use Nexus Bridge & Execute for cross-chain movements
- Leverage XCS Swaps for asset conversions
- Utilize intent-based execution for complex multi-chain operations

## Development

### Running Tests
```bash
# Create test file
node agents/examples/test.js
```

### Adding New Agents
1. Extend `BaseAgent` class
2. Implement `execute()` method
3. Register with orchestrator in `agents/index.js`

### Customization
- Modify treasury thresholds in `treasuryAgent.js`
- Update knowledge graph in `routeOptimizerAgent.js`
- Customize analysis metrics in `financialAnalysisAgent.js`

## Security Considerations

- All recipient addresses are validated before processing
- Multi-signature approval system for financial department
- Transaction monitoring and alerts
- Audit trail for all operations

## Future Enhancements

1. **Real Avail Nexus SDK Integration**
   - Replace simulated transactions with actual cross-chain operations

2. **Enhanced MeTTa Integration**
   - Deep integration with MeTTa reasoning engine
   - Advanced optimization algorithms

3. **Agentverse Deployment**
   - Deploy agents on Fetch.ai Agentverse
   - Enable autonomous agent communication

4. **Advanced Analytics**
   - Predictive spending analysis
   - Tax optimization suggestions
   - Budget forecasting

## License

MIT
