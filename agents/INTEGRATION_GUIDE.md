# ASI Agent Integration Guide

This guide explains how to integrate the ASI agent system with your frontend and other services.

## Quick Start

### 1. Installation

The agent system is already set up in the `agents/` directory. No additional installation required.

### 2. Initialize the System

```javascript
import PayrollAgentSystem from './agents/index.js';

const agentSystem = new PayrollAgentSystem();
await agentSystem.initialize();
```

### 3. Use the API Endpoints

The system provides RESTful API endpoints in `/pages/api/agents/`:

- `POST /api/agents/payroll` - Submit payroll request
- `GET /api/agents/status` - Check request status
- `POST /api/agents/analysis` - Get financial analysis
- `GET /api/agents/pending` - Get pending requests (finance dept)
- `POST /api/agents/approve` - Approve/reject request (finance dept)
- `GET /api/agents/health` - System health check

## Frontend Integration Examples

### Employee Chat Interface

```javascript
// Employee submits a natural language request
async function submitPayrollRequest(userMessage, recipientAddress) {
  const response = await fetch('/api/agents/payroll', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      naturalLanguage: userMessage,
      recipientAddress: recipientAddress,
      totalAmount: 5000, // Could be extracted from user profile
      employeeId: getCurrentEmployeeId()
    })
  });

  const result = await response.json();

  if (result.success) {
    // Show summary to user
    displaySummary(result.data.summary);
    // Store request ID for status tracking
    storeRequestId(result.data.requestId);
  }
}

// Example usage:
// submitPayrollRequest("I want 50% ETH and 50% USDC", "0x742d35...")
```

### Status Tracking Component

```javascript
// Check request status
async function checkRequestStatus(requestId) {
  const response = await fetch(`/api/agents/status?requestId=${requestId}`);
  const result = await response.json();

  if (result.success) {
    return {
      status: result.data.status,
      description: result.data.statusDescription,
      timeline: result.data.timeline,
      nextAction: result.data.nextAction
    };
  }
}

// React Component Example
function StatusTracker({ requestId }) {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    const interval = setInterval(async () => {
      const data = await checkRequestStatus(requestId);
      setStatus(data);
    }, 5000); // Poll every 5 seconds

    return () => clearInterval(interval);
  }, [requestId]);

  return (
    <div>
      <h3>Request Status: {status?.status}</h3>
      <p>{status?.description}</p>
      <p>Next: {status?.nextAction}</p>
      <Timeline events={status?.timeline} />
    </div>
  );
}
```

### Financial Department Dashboard

```javascript
// Get all pending requests
async function getPendingRequests() {
  const response = await fetch('/api/agents/pending');
  const result = await response.json();

  if (result.success) {
    return result.data.requests;
  }
}

// Approve a request
async function approveRequest(requestId, approved) {
  const response = await fetch('/api/agents/approve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requestId, approved })
  });

  const result = await response.json();
  return result;
}

// React Component Example
function FinanceDashboard() {
  const [pending, setPending] = useState([]);

  useEffect(() => {
    loadPendingRequests();
  }, []);

  async function loadPendingRequests() {
    const requests = await getPendingRequests();
    setPending(requests);
  }

  async function handleApprove(requestId) {
    await approveRequest(requestId, true);
    await loadPendingRequests(); // Refresh list
  }

  async function handleReject(requestId) {
    await approveRequest(requestId, false);
    await loadPendingRequests();
  }

  return (
    <div>
      <h2>Pending Requests ({pending.length})</h2>
      {pending.map(req => (
        <div key={req.requestId}>
          <p>Employee: {req.jsonPayload.employee.id}</p>
          <p>Amount: {req.jsonPayload.payment.totalsByAsset.map(a =>
            `${a.amount} ${a.asset}`).join(', ')}</p>
          <button onClick={() => handleApprove(req.requestId)}>
            Approve
          </button>
          <button onClick={() => handleReject(req.requestId)}>
            Reject
          </button>
        </div>
      ))}
    </div>
  );
}
```

### Financial Analysis Component

```javascript
// Get financial analysis
async function getFinancialAnalysis(employeeId, query) {
  const response = await fetch('/api/agents/analysis', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ employeeId, query })
  });

  const result = await response.json();

  if (result.success) {
    return result.data.analysis;
  }
}

// React Component Example
function AnalysisView({ employeeId }) {
  const [analysis, setAnalysis] = useState(null);

  async function requestAnalysis(query) {
    const data = await getFinancialAnalysis(employeeId, query);
    setAnalysis(data);
  }

  return (
    <div>
      <button onClick={() => requestAnalysis('previous 5 payrolls')}>
        Show Last 5 Payrolls
      </button>
      <button onClick={() => requestAnalysis('spending trends')}>
        Show Spending Trends
      </button>
      <button onClick={() => requestAnalysis('comprehensive analysis')}>
        Comprehensive Analysis
      </button>

      {analysis && (
        <div>
          <h3>Analysis Results</h3>
          <pre>{JSON.stringify(analysis, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
```

## ASI:One Chat Interface Integration

The system is designed to work with ASI:One's natural language chat interface:

```javascript
// Example ASI:One integration
import { ASIOneChat } from '@asi-alliance/asione'; // Hypothetical

const chat = new ASIOneChat({
  onMessage: async (userMessage, context) => {
    // Determine intent
    if (isPayrollRequest(userMessage)) {
      return await submitPayrollRequest(
        userMessage,
        context.userAddress
      );
    } else if (isStatusQuery(userMessage)) {
      return await checkRequestStatus(context.lastRequestId);
    } else if (isAnalysisQuery(userMessage)) {
      return await getFinancialAnalysis(
        context.employeeId,
        userMessage
      );
    }
  }
});

// Helper functions
function isPayrollRequest(message) {
  return message.toLowerCase().includes('paycheck') ||
         message.toLowerCase().includes('salary') ||
         message.toLowerCase().includes('payment');
}

function isStatusQuery(message) {
  return message.toLowerCase().includes('status') ||
         message.toLowerCase().includes('where is my');
}

function isAnalysisQuery(message) {
  return message.toLowerCase().includes('analysis') ||
         message.toLowerCase().includes('previous payrolls') ||
         message.toLowerCase().includes('spending');
}
```

## Avail Nexus SDK Integration

To integrate with Avail Nexus SDK for actual cross-chain transactions:

```javascript
// In agents/utils/agentOrchestrator.js

import { AvailNexus } from '@avail/nexus-sdk'; // Hypothetical

class AgentOrchestrator {
  constructor() {
    // ... existing code ...
    this.nexus = new AvailNexus({
      apiKey: process.env.AVAIL_API_KEY
    });
  }

  async executeTransactionWithNexus(route) {
    // Replace simulateTransactionExecution with real implementation

    if (route.sourceChain === route.targetChain) {
      // Same-chain execution
      return await this.nexus.execute({
        chain: route.targetChain,
        asset: route.asset,
        recipients: route.recipients
      });
    } else {
      // Cross-chain bridge and execute
      return await this.nexus.bridgeAndExecute({
        sourceChain: route.sourceChain,
        targetChain: route.targetChain,
        asset: route.asset,
        amount: route.totalAmount,
        recipients: route.recipients
      });
    }
  }
}
```

## MeTTa Knowledge Graph Integration

For deeper MeTTa integration:

```javascript
// In agents/route-optimizer/routeOptimizerAgent.js

import { MeTTaEngine } from '@asi-alliance/metta'; // Hypothetical

class RouteOptimizerAgent extends BaseAgent {
  constructor() {
    super(...);
    this.metta = new MeTTaEngine();
    this.initializeMeTTaKnowledgeBase();
  }

  async initializeMeTTaKnowledgeBase() {
    // Load knowledge base with facts about chains, bridges, costs
    await this.metta.addFacts([
      { chain: 'ethereum', gasPrice: 'high', liquidity: 'highest' },
      { chain: 'arbitrum', gasPrice: 'low', liquidity: 'high' },
      { bridge: ['ethereum', 'arbitrum'], cost: 'low', time: 'fast' },
      // ... more facts
    ]);
  }

  async calculateOptimalRoute(group) {
    // Use MeTTa reasoning to find optimal route
    const query = `
      (findOptimalRoute
        (source ?src)
        (target ${group.chain})
        (asset ${group.asset})
        (minimize cost))
    `;

    const result = await this.metta.query(query);
    return this.parseMetaResult(result, group);
  }
}
```

## Environment Variables

Create a `.env.local` file:

```bash
# Avail Nexus SDK
AVAIL_API_KEY=your_avail_api_key

# ASI Alliance
ASI_API_KEY=your_asi_api_key

# Database (for persistent storage)
DATABASE_URL=postgresql://...

# Optional: Notification services
SLACK_WEBHOOK_URL=https://hooks.slack.com/...
EMAIL_SERVICE_KEY=your_email_key
```

## Error Handling

```javascript
// Robust error handling example
async function submitPayrollRequest(data) {
  try {
    const response = await fetch('/api/agents/payroll', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error);
    }

    return result.data;
  } catch (error) {
    console.error('Failed to submit payroll request:', error);

    // User-friendly error messages
    if (error.message.includes('address')) {
      throw new Error('Invalid recipient address. Please check and try again.');
    } else if (error.message.includes('balance')) {
      throw new Error('Insufficient company balance. Please contact finance department.');
    } else {
      throw new Error('Failed to submit request. Please try again later.');
    }
  }
}
```

## Production Considerations

1. **Database Integration**: Replace in-memory Map with persistent database
2. **Authentication**: Add proper auth middleware to API endpoints
3. **Rate Limiting**: Implement rate limiting on API endpoints
4. **Monitoring**: Add logging and monitoring (e.g., Datadog, Sentry)
5. **Websockets**: Use WebSocket for real-time status updates instead of polling
6. **Caching**: Cache frequently accessed data (agent status, pending counts)
7. **Queue System**: Use job queue (e.g., Bull, BullMQ) for async processing

## Testing

```bash
# Run the test suite
node agents/examples/test.js
```

## Support

For issues or questions:
- Check the README.md in the agents/ directory
- Review the individual agent files for detailed documentation
- Refer to ASI Alliance documentation for MeTTa and Agentverse
- Refer to Avail documentation for Nexus SDK
